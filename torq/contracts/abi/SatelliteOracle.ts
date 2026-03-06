export const SatelliteOracle = [
	{
		type: 'function',
		name: 'pushWildfireData',
		inputs: [
			{
				name: 'data',
				type: 'tuple[]',
				components: [
					{ name: 'latitude', type: 'int256' },
					{ name: 'longitude', type: 'int256' },
					{ name: 'brightness', type: 'uint256' },
					{ name: 'confidence', type: 'uint256' },
					{ name: 'frp', type: 'uint256' },
					{ name: 'timestamp', type: 'uint256' },
					{ name: 'satellite', type: 'bytes32' },
				],
			},
		],
		outputs: [],
		stateMutability: 'nonpayable',
	},
	{
		type: 'function',
		name: 'checkActiveFire',
		inputs: [
			{
				name: 'area',
				type: 'tuple',
				components: [
					{ name: 'minLat', type: 'int256' },
					{ name: 'maxLat', type: 'int256' },
					{ name: 'minLon', type: 'int256' },
					{ name: 'maxLon', type: 'int256' },
				],
			},
			{ name: 'minConfidence', type: 'uint256' },
		],
		outputs: [
			{ name: 'hasActiveFire', type: 'bool' },
			{ name: 'fireCount', type: 'uint256' },
		],
		stateMutability: 'view',
	},
	{
		type: 'function',
		name: 'getTotalFireDetections',
		inputs: [],
		outputs: [{ name: '', type: 'uint256' }],
		stateMutability: 'view',
	},
	{
		type: 'event',
		name: 'WildfireDataReceived',
		inputs: [
			{ name: 'requestId', type: 'bytes32', indexed: true },
			{ name: 'latitude', type: 'int256', indexed: false },
			{ name: 'longitude', type: 'int256', indexed: false },
			{ name: 'confidence', type: 'uint256', indexed: false },
			{ name: 'timestamp', type: 'uint256', indexed: false },
		],
	},
] as const
