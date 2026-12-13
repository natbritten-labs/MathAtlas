/**
 * Tidal harmonic constituents and official predictions for San Francisco, California
 * (NOAA CO-OPS station 9414290, at the Golden Gate, 37.806° N, 122.466° W).
 *
 * Source: NOAA Center for Operational Oceanographic Products and Services (CO-OPS).
 *   Constituents: https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/9414290/harcon.json?units=metric
 *   Predictions:  https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&station=9414290
 *                 &begin_date=20260101&end_date=20260131 23:00&datum=MSL&time_zone=gmt&units=metric&interval=h
 * Retrieved 2026-12-13. Data produced by the US federal government are in the public domain.
 *
 * Amplitudes are in metres, phases are NOAA's Greenwich epochs (phase_GMT) in degrees and speeds are
 * in degrees per hour. NOAA's note on the constituents: "Vector Averaged (5-years). Mm and Msf are
 * unstable and not used. Sa and SSa from 20-year analysis". Constituents NOAA lists with zero
 * amplitude (S4, S6, MM, MSF) are left out; so is M1 (amplitude 0.011 m), whose astronomical
 * argument is not a simple combination of the mean longitudes and is not modelled here.
 */

export interface TideConstituent {
  name: string;
  description: string;
  /** Metres. */
  amplitude: number;
  /** Greenwich phase lag, degrees. */
  phase: number;
  /** Degrees per hour. */
  speed: number;
}

export const SAN_FRANCISCO_CONSTITUENTS: TideConstituent[] = [
  { name: 'M2', description: 'Principal lunar semidiurnal constituent', amplitude: 0.576, phase: 208.2, speed: 28.984104 },
  { name: 'S2', description: 'Principal solar semidiurnal constituent', amplitude: 0.137, phase: 216.2, speed: 30.0 },
  { name: 'N2', description: 'Larger lunar elliptic semidiurnal constituent', amplitude: 0.122, phase: 183.2, speed: 28.43973 },
  { name: 'K1', description: 'Lunar diurnal constituent', amplitude: 0.37, phase: 225.4, speed: 15.041069 },
  { name: 'M4', description: 'Shallow water overtides of principal lunar constituent', amplitude: 0.022, phase: 136.8, speed: 57.96821 },
  { name: 'O1', description: 'Lunar diurnal constituent', amplitude: 0.23, phase: 208.4, speed: 13.943035 },
  { name: 'M6', description: 'Shallow water overtides of principal lunar constituent', amplitude: 0.002, phase: 7.3, speed: 86.95232 },
  { name: 'MK3', description: 'Shallow water terdiurnal', amplitude: 0.018, phase: 124.1, speed: 44.025173 },
  { name: 'MN4', description: 'Shallow water quarter diurnal constituent', amplitude: 0.008, phase: 112.0, speed: 57.423832 },
  { name: 'NU2', description: 'Larger lunar evectional constituent', amplitude: 0.026, phase: 189.9, speed: 28.512583 },
  { name: 'MU2', description: 'Variational constituent', amplitude: 0.007, phase: 100.2, speed: 27.968208 },
  { name: '2N2', description: 'Lunar elliptical semidiurnal second-order constituent', amplitude: 0.013, phase: 153.3, speed: 27.895355 },
  { name: 'OO1', description: 'Lunar diurnal', amplitude: 0.012, phase: 260.0, speed: 16.139101 },
  { name: 'LAM2', description: 'Smaller lunar evectional constituent', amplitude: 0.007, phase: 214.3, speed: 29.455626 },
  { name: 'S1', description: 'Solar diurnal constituent', amplitude: 0.007, phase: 282.6, speed: 15.0 },
  { name: 'J1', description: 'Smaller lunar elliptic diurnal constituent', amplitude: 0.019, phase: 244.3, speed: 15.5854435 },
  { name: 'SSA', description: 'Solar semiannual constituent', amplitude: 0.03, phase: 272.3, speed: 0.0821373 },
  { name: 'SA', description: 'Solar annual constituent', amplitude: 0.044, phase: 200.2, speed: 0.0410686 },
  { name: 'MF', description: 'Lunisolar fortnightly constituent', amplitude: 0.015, phase: 153.1, speed: 1.0980331 },
  { name: 'RHO', description: 'Larger lunar evectional diurnal constituent', amplitude: 0.009, phase: 200.0, speed: 13.471515 },
  { name: 'Q1', description: 'Larger lunar elliptic diurnal constituent', amplitude: 0.041, phase: 202.4, speed: 13.398661 },
  { name: 'T2', description: 'Larger solar elliptic constituent', amplitude: 0.009, phase: 204.6, speed: 29.958933 },
  { name: 'R2', description: 'Smaller solar elliptic constituent', amplitude: 0.001, phase: 126.8, speed: 30.041067 },
  { name: '2Q1', description: 'Larger elliptic diurnal', amplitude: 0.006, phase: 208.6, speed: 12.854286 },
  { name: 'P1', description: 'Solar diurnal constituent', amplitude: 0.114, phase: 222.1, speed: 14.958931 },
  { name: '2SM2', description: 'Shallow water semidiurnal constituent', amplitude: 0.003, phase: 37.3, speed: 31.015896 },
  { name: 'M3', description: 'Lunar terdiurnal constituent', amplitude: 0.003, phase: 37.6, speed: 43.47616 },
  { name: 'L2', description: 'Smaller lunar elliptic semidiurnal constituent', amplitude: 0.018, phase: 229.6, speed: 29.528479 },
  { name: '2MK3', description: 'Shallow water terdiurnal constituent', amplitude: 0.014, phase: 92.2, speed: 42.92714 },
  { name: 'K2', description: 'Lunisolar semidiurnal constituent', amplitude: 0.04, phase: 206.0, speed: 30.082138 },
  { name: 'M8', description: 'Shallow water eighth diurnal constituent', amplitude: 0.001, phase: 108.5, speed: 115.93642 },
  { name: 'MS4', description: 'Shallow water quarter diurnal constituent', amplitude: 0.01, phase: 149.0, speed: 58.984104 },
];

/** Start of the official predictions: 2026-01-01 00:00 UTC. */
export const SAN_FRANCISCO_PREDICTIONS_START = Date.UTC(2026, 0, 1);

/** NOAA's hourly predicted water level for January 2026, metres above mean sea level. */
export const SAN_FRANCISCO_PREDICTIONS: readonly number[] = [
  -1.178, -0.958, -0.653, -0.314, 0.021, 0.292, 0.436, 0.427, 0.298, 0.13, 0.02, 0.032, 0.175, 0.421, 0.712, 0.977, 1.155, 1.187, 1.017, 0.629, 0.083, -0.505, -1.0, -1.303,
  -1.387, -1.273, -1.012, -0.664, -0.28, 0.094, 0.386, 0.526, 0.493, 0.332, 0.141, 0.024, 0.041, 0.196, 0.457, 0.759, 1.028, 1.201, 1.212, 1.0, 0.562, -0.028, -0.638, -1.127,
  -1.402, -1.447, -1.293, -0.994, -0.611, -0.197, 0.193, 0.478, 0.588, 0.514, 0.317, 0.107, -0.011, 0.016, 0.187, 0.461, 0.77, 1.039, 1.202, 1.186, 0.935, 0.459, -0.151, -0.753,
  -1.208, -1.437, -1.435, -1.239, -0.907, -0.501, -0.075, 0.307, 0.559, 0.62, 0.497, 0.267, 0.046, -0.065, -0.025, 0.157, 0.437, 0.745, 1.005, 1.148, 1.101, 0.816, 0.322, -0.279,
  -0.842, -1.237, -1.405, -1.352, -1.117, -0.761, -0.345, 0.073, 0.424, 0.623, 0.625, 0.454, 0.199, -0.023, -0.124, -0.074, 0.112, 0.388, 0.682, 0.921, 1.036, 0.957, 0.652, 0.165,
  -0.395, -0.889, -1.207, -1.306, -1.201, -0.935, -0.567, -0.158, 0.232, 0.531, 0.666, 0.607, 0.397, 0.129, -0.088, -0.18, -0.127, 0.052, 0.311, 0.579, 0.786, 0.868, 0.765, 0.461,
  0.011, -0.477, -0.881, -1.111, -1.143, -0.995, -0.708, -0.343, 0.041, 0.385, 0.62, 0.687, 0.575, 0.336, 0.063, -0.147, -0.235, -0.189, -0.027, 0.203, 0.435, 0.606, 0.661, 0.552,
  0.276, -0.108, -0.503, -0.807, -0.952, -0.927, -0.749, -0.458, -0.111, 0.232, 0.518, 0.685, 0.688, 0.533, 0.275, 0.001, -0.205, -0.298, -0.268, -0.132, 0.064, 0.259, 0.401, 0.444,
  0.353, 0.132, -0.166, -0.459, -0.669, -0.745, -0.68, -0.489, -0.209, 0.104, 0.397, 0.621, 0.724, 0.674, 0.486, 0.215, -0.061, -0.271, -0.377, -0.368, -0.26, -0.095, 0.071, 0.2,
  0.253, 0.203, 0.055, -0.15, -0.35, -0.484, -0.514, -0.431, -0.244, 0.013, 0.286, 0.528, 0.694, 0.742, 0.649, 0.435, 0.15, -0.135, -0.356, -0.478, -0.489, -0.402, -0.258, -0.103,
  0.033, 0.118, 0.125, 0.054, -0.068, -0.198, -0.285, -0.293, -0.21, -0.037, 0.193, 0.427, 0.624, 0.744, 0.748, 0.619, 0.378, 0.073, -0.228, -0.463, -0.598, -0.62, -0.54, -0.4,
  -0.236, -0.073, 0.057, 0.124, 0.118, 0.052, -0.039, -0.107, -0.112, -0.037, 0.121, 0.327, 0.532, 0.695, 0.78, 0.747, 0.583, 0.309, -0.023, -0.344, -0.591, -0.729, -0.745, -0.656,
  -0.5, -0.31, -0.108, 0.069, 0.184, 0.216, 0.173, 0.091, 0.024, 0.012, 0.081, 0.231, 0.424, 0.612, 0.754, 0.811, 0.741, 0.536, 0.222, -0.143, -0.481, -0.729, -0.854, -0.847,
  -0.731, -0.545, -0.318, -0.075, 0.137, 0.274, 0.313, 0.263, 0.17, 0.093, 0.079, 0.152, 0.306, 0.5, 0.682, 0.81, 0.839, 0.726, 0.47, 0.108, -0.289, -0.634, -0.867, -0.96,
  -0.914, -0.758, -0.532, -0.265, 0.009, 0.235, 0.364, 0.378, 0.3, 0.188, 0.107, 0.103, 0.194, 0.366, 0.569, 0.751, 0.865, 0.857, 0.691, 0.374, -0.038, -0.457, -0.793, -0.991,
  -1.035, -0.936, -0.732, -0.463, -0.164, 0.123, 0.335, 0.427, 0.397, 0.283, 0.156, 0.085, 0.106, 0.228, 0.425, 0.642, 0.822, 0.911, 0.854, 0.621, 0.24, -0.215, -0.639, -0.945,
  -1.089, -1.07, -0.911, -0.656, -0.349, -0.031, 0.246, 0.418, 0.453, 0.367, 0.22, 0.094, 0.048, 0.108, 0.268, 0.492, 0.717, 0.885, 0.935, 0.814, 0.507, 0.065, -0.415, -0.822,
  -1.075, -1.149, -1.057, -0.834, -0.532, -0.199, 0.12, 0.362, 0.472, 0.436, 0.297, 0.131, 0.022, 0.015, 0.12, 0.318, 0.562, 0.784, 0.924, 0.92, 0.724, 0.346, -0.14, -0.62,
  -0.983, -1.162, -1.154, -0.987, -0.705, -0.365, -0.022, 0.274, 0.459, 0.49, 0.382, 0.199, 0.031, -0.048, -0.008, 0.141, 0.369, 0.62, 0.824, 0.921, 0.852, 0.584, 0.15, -0.353,
  -0.802, -1.094, -1.185, -1.092, -0.853, -0.522, -0.163, 0.169, 0.418, 0.526, 0.473, 0.299, 0.087, -0.07, -0.11, -0.026, 0.16, 0.405, 0.647, 0.82, 0.865, 0.731, 0.406, -0.054,
  -0.539, -0.926, -1.128, -1.126, -0.952, -0.656, -0.297, 0.06, 0.356, 0.538, 0.559, 0.424, 0.196, -0.03, -0.166, -0.169, -0.05, 0.157, 0.403, 0.625, 0.758, 0.753, 0.571, 0.218,
  -0.231, -0.662, -0.962, -1.067, -0.979, -0.742, -0.41, -0.046, 0.283, 0.523, 0.625, 0.559, 0.352, 0.084, -0.147, -0.262, -0.237, -0.098, 0.114, 0.349, 0.542, 0.639, 0.599, 0.397,
  0.056, -0.344, -0.692, -0.896, -0.911, -0.757, -0.482, -0.14, 0.204, 0.486, 0.658, 0.677, 0.533, 0.269, -0.026, -0.258, -0.361, -0.325, -0.184, 0.02, 0.235, 0.402, 0.478, 0.43,
  0.246, -0.047, -0.368, -0.623, -0.737, -0.685, -0.493, -0.207, 0.121, 0.427, 0.652, 0.755, 0.704, 0.497, 0.192, -0.124, -0.363, -0.469, -0.442, -0.314, -0.127, 0.069, 0.224, 0.301,
  0.279, 0.146, -0.069, -0.3, -0.469, -0.519, -0.431, -0.23, 0.044, 0.342, 0.603, 0.776, 0.823, 0.719, 0.469, 0.132, -0.206, -0.465, -0.592, -0.588, -0.483, -0.313, -0.125, 0.035,
  0.142, 0.174, 0.117, -0.012, -0.162, -0.272, -0.289, -0.196, -0.009, 0.239, 0.505, 0.729, 0.864, 0.877, 0.74, 0.462, 0.096, -0.274, -0.566, -0.729, -0.757, -0.674, -0.513, -0.32,
  -0.132, 0.028, 0.133, 0.156, 0.102, 0.005, -0.079, -0.096, -0.021, 0.14, 0.365, 0.607, 0.811, 0.93, 0.93, 0.777, 0.476, 0.077, -0.335, -0.672, -0.876, -0.934, -0.864, -0.699,
  -0.482, -0.249, -0.023, 0.155, 0.246, 0.238, 0.159, 0.067, 0.026, 0.073, 0.212, 0.423, 0.66, 0.863, 0.988, 0.989, 0.827, 0.501, 0.061, -0.4, -0.785, -1.023, -1.099, -1.027,
  -0.841, -0.587, -0.299, -0.008, 0.23, 0.36, 0.362, 0.265, 0.14, 0.065, 0.087, 0.217, 0.431, 0.679, 0.899, 1.041, 1.049, 0.875, 0.516, 0.03, -0.48, -0.901, -1.158, -1.232,
  -1.139, -0.919, -0.619, -0.276, 0.067, 0.338, 0.47, 0.446, 0.305, 0.136, 0.031, 0.041, 0.177, 0.41, 0.682, 0.926, 1.086, 1.095, 0.899, 0.5, -0.032, -0.578, -1.014, -1.265,
  -1.314, -1.184, -0.919, -0.572, -0.184, 0.187, 0.456, 0.555, 0.476, 0.279, 0.069, -0.053, -0.038, 0.118, 0.378, 0.675, 0.941, 1.109, 1.106, 0.877, 0.436, -0.131, -0.689, -1.111,
];
