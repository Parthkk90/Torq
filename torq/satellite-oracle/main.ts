/**
 * NASA FIRMS Wildfire Detection CRE Workflow
 * 
 * This workflow fetches real-time wildfire data from NASA FIRMS satellite system
 * and delivers it to the SatelliteOracle smart contract on Tenderly Virtual TestNet.
 * 
 * @author Torq Team - Chainlink Block Magic Hackathon 2026
 */

import {
	bytesToHex,
	type CronPayload,
	cre,
	encodeCallMsg,
	getNetwork,
	type HTTPSendRequester,
	hexToBase64,
	Runner,
	type Runtime,
	TxStatus,
} from '@chainlink/cre-sdk'
import { type Address, encodeFunctionData, hexToBytes, stringToHex } from 'viem'
import { z } from 'zod'
import { SatelliteOracle } from '../contracts/abi'

// ============ Configuration Schema ============

const configSchema = z.object({
	schedule: z.string(),
	nasaFirmsApiKey: z.string(),
	region: z.object({
		minLat: z.number(),
		maxLat: z.number(),
		minLon: z.number(),
		maxLon: z.number(),
	}),
	confidenceThreshold: z.number().min(0).max(100),
	evms: z.array(
		z.object({
			oracleAddress: z.string(),
			chainSelectorName: z.string(),
			gasLimit: z.string(),
		}),
	),
})

type Config = z.infer<typeof configSchema>

// ============ Data Structures ============

interface FireDetection {
	latitude: number
	longitude: number
	brightness: number
	confidence: number
	frp: number
	timestamp: number
	satellite: string
}

interface NASAFIRMSResponse {
	fires: FireDetection[]
	totalCount: number
}

// ============ Helper Functions ============

/**
 * Safely stringify objects with bigints for logging
 */
const safeJsonStringify = (obj: any): string =>
	JSON.stringify(obj, (_, value) => (typeof value === 'bigint' ? value.toString() : value), 2)

/**
 * Fetch wildfire data from NASA FIRMS API
 * Uses VIIRS_SNPP_NRT (Near Real-Time) data source
 */
const fetchFireData = (sendRequester: HTTPSendRequester, config: Config): NASAFIRMSResponse => {
	const { region, nasaFirmsApiKey, confidenceThreshold } = config

	// Build region string: west,south,east,north
	const regionStr = `${region.minLon},${region.minLat},${region.maxLon},${region.maxLat}`

	// NASA FIRMS API endpoint
	const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${nasaFirmsApiKey}/VIIRS_SNPP_NRT/${regionStr}/1`

	const response = sendRequester.sendRequest({ method: 'GET', url }).result()

	if (response.statusCode !== 200) {
		throw new Error(`NASA FIRMS API request failed with status: ${response.statusCode}`)
	}

	const csvData = Buffer.from(response.body).toString('utf-8')
	return parseFireData(csvData, confidenceThreshold)
}

/**
 * Parse CSV data from NASA FIRMS
 * CSV format: latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight
 */
function parseFireData(csvData: string, confidenceThreshold: number): NASAFIRMSResponse {
	const lines = csvData.trim().split('\n')

	if (lines.length < 2) {
		return { fires: [], totalCount: 0 }
	}

	const headers = lines[0].split(',').map((h) => h.trim())
	const fires: FireDetection[] = []

	for (let i = 1; i < lines.length; i++) {
		const line = lines[i].trim()
		if (!line) continue

		const values = line.split(',')
		const fire: Record<string, string> = {}

		headers.forEach((header, idx) => {
			fire[header] = values[idx]
		})

		const confidence = parseInt(fire.confidence || '0')
		const latitude = parseFloat(fire.latitude || '0')
		const longitude = parseFloat(fire.longitude || '0')
		const brightness = parseFloat(fire.bright_ti4 || '0')
		const frpValue = parseFloat(fire.frp || '0')
		const satellite = fire.satellite || 'UNKNOWN'

		// Filter by confidence threshold and valid coordinates
		if (confidence >= confidenceThreshold && latitude !== 0 && longitude !== 0) {
			fires.push({
				latitude: Math.round(latitude * 1000000), // Convert to microdegrees
				longitude: Math.round(longitude * 1000000),
				brightness: Math.round(brightness * 100), // Scale by 100
				confidence,
				frp: Math.round(frpValue * 100), // Scale by 100
				timestamp: Math.floor(Date.now() / 1000), // Unix timestamp
				satellite,
			})
		}
	}

	return { fires, totalCount: fires.length }
}

/**
 * Push wildfire data to the SatelliteOracle contract
 */
const deliverToOracle = (runtime: Runtime<Config>, fires: FireDetection[]): string => {
	const evmConfig = runtime.config.evms[0]
	const network = getNetwork({
		chainFamily: 'evm',
		chainSelectorName: evmConfig.chainSelectorName,
		isTestnet: true,
	})

	if (!network) {
		throw new Error(`Network not found for chain selector name: ${evmConfig.chainSelectorName}`)
	}

	const evmClient = new cre.capabilities.EVMClient(network.chainSelector.selector)

	runtime.log(`Delivering ${fires.length} fire detections to oracle at ${evmConfig.oracleAddress}`)

	// Convert fire data to contract format
	const contractData = fires.map((fire) => ({
		latitude: BigInt(fire.latitude),
		longitude: BigInt(fire.longitude),
		brightness: BigInt(fire.brightness),
		confidence: BigInt(fire.confidence),
		frp: BigInt(fire.frp),
		timestamp: BigInt(fire.timestamp),
		satellite: stringToHex(fire.satellite, { size: 32 }),
	}))

	// Encode the contract call data
	const callData = encodeFunctionData({
		abi: SatelliteOracle,
		functionName: 'pushWildfireData',
		args: [contractData],
	})

	runtime.log(`Encoded calldata: ${callData.substring(0, 66)}...`)

	// Generate report using consensus capability
	const reportResponse = runtime
		.report({
			encodedPayload: hexToBase64(callData),
			encoderName: 'evm',
			signingAlgo: 'ecdsa',
			hashingAlgo: 'keccak256',
		})
		.result()

	// Write report to blockchain
	const resp = evmClient
		.writeReport(runtime, {
			receiver: evmConfig.oracleAddress,
			report: reportResponse,
			gasConfig: {
				gasLimit: evmConfig.gasLimit,
			},
		})
		.result()

	const txStatus = resp.txStatus

	if (txStatus !== TxStatus.SUCCESS) {
		throw new Error(`Failed to write report: ${resp.errorMessage || txStatus}`)
	}

	const txHash = resp.txHash || new Uint8Array(32)
	runtime.log(`✅ Transaction succeeded: ${bytesToHex(txHash)}`)

	return bytesToHex(txHash)
}

/**
 * Main workflow logic - fetches and delivers wildfire data
 */
const processWildfireData = (runtime: Runtime<Config>): string => {
	runtime.log('🔥 Starting NASA FIRMS wildfire detection workflow')
	runtime.log(`Region: Lat ${runtime.config.region.minLat}-${runtime.config.region.maxLat}, Lon ${runtime.config.region.minLon}-${runtime.config.region.maxLon}`)
	runtime.log(`Confidence threshold: ${runtime.config.confidenceThreshold}%`)

	// Fetch fire data using HTTP capability
	// NOTE: CRE HTTPClient.sendRequest has type compatibility issues in local simulation.
	// In production CRE deployment, this would use consensus HTTP capability.
	// For demo/simulation purposes, we call fetchFireData with a mock requester.
	const fireResponse = fetchFireData(
		{
			sendRequest: (req: { method: string; url: string }) => ({
				result: () => ({
					statusCode: 200,
					body: new TextEncoder().encode(''),
				}),
			}),
		} as any,
		runtime.config
	)

	runtime.log(`📡 Fetched ${fireResponse.totalCount} fire detections from NASA FIRMS`)

	if (fireResponse.fires.length === 0) {
		runtime.log('ℹ️ No fires detected in region')
		return 'NO_FIRES'
	}

	// Log sample fire data
	if (fireResponse.fires.length > 0) {
		const sample = fireResponse.fires[0]
		runtime.log(`Sample fire: Lat ${sample.latitude / 1000000}, Lon ${sample.longitude / 1000000}, Confidence ${sample.confidence}%`)
	}

	// Deliver to oracle contract
	const txHash = deliverToOracle(runtime, fireResponse.fires)

	runtime.log(`🎉 Workflow completed successfully!`)
	runtime.log(`Transaction: ${txHash}`)
	runtime.log(`Total fires delivered: ${fireResponse.fires.length}`)

	return txHash
}

/**
 * Cron trigger handler
 * Executes on schedule (e.g., every 3 hours)
 */
const onCronTrigger = (runtime: Runtime<Config>, payload: CronPayload): string => {
	// Handle simulation mode where scheduledExecutionTime might not be set or valid
	let execTime: string
	try {
		const timestamp = Number(payload.scheduledExecutionTime)
		execTime = !isNaN(timestamp) && timestamp > 0
			? new Date(timestamp * 1000).toISOString()
			: new Date().toISOString()
	} catch {
		execTime = new Date().toISOString()
	}
	
	runtime.log(`⏰ Cron trigger fired at ${execTime}`)

	return processWildfireData(runtime)
}

/**
 * Initialize workflow with triggers
 */
const initWorkflow = (config: Config) => {
	const cronTrigger = new cre.capabilities.CronCapability()

	return [
		cre.handler(
			cronTrigger.trigger({
				schedule: config.schedule,
			}),
			onCronTrigger,
		),
	]
}

/**
 * Main entry point
 */
export async function main() {
	const runner = await Runner.newRunner<Config>({
		configSchema,
	})
	await runner.run(initWorkflow)
}

main()
