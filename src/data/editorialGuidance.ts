import type { PanelType } from '../types/panel'
import type { PowertrainVariant } from '../types/vehicle'

// Digital specs template 1.8.26. These notes belong to the editor only.
export const guidance = {
  motorPosition: 'Include motor position only if the vehicle can drive on electric power alone. Select every position that applies.',
  bodyStyle: 'Include the body style in the heading when it helps identify the car. For a coupe with 25 ft³ or less of rear passenger space, enter 2+2 under Passengers.',
  trims: 'List each trim with its own base price. Use one row per trim, such as sDrive and xDrive.',
  engines: 'List engines from least to most powerful. Use Move up and Move down to change the order.',
  combined: 'Use combined power and torque only when the manufacturer supplies them. Leave any unpublished total blank.',
  battery: 'For EVs and plug-in hybrids, round battery capacity to the nearest whole kWh. Omit capacity for non-plug-in hybrids.',
  motorRpm: 'If you know the rpm, use separate Power and Torque lines with rpm in the HTML editor. Remove the corresponding figures from the Motor line to avoid repeating them.',
}

const notes: Record<string, string> = {
  'base-price': 'Use the base price of the vehicle and trim named in the heading. Follow it with the as-tested price, as in $51,995/$53,785.',
  options: 'List each option followed by a comma and its price. Separate options with semicolons.',
  transmission: 'Use wording such as “6-speed manual,” “8-speed dual-clutch automatic,” or “continuously variable automatic.” Write “direct-drive” without a speed count.',
  suspension: 'List front/rear suspension, as in struts/multilink or control arms/live axle.',
  brakes: 'List front/rear diameter and brake type, as in 13.8-in vented disc/12.0-in disc. Include details such as cross-drilled, grooved, or carbon-ceramic when applicable.',
  'tire-size': 'Enter a shared size once, as in 265/35ZR-20 (92Y). For different sizes, separate front and rear with a spaced slash, as in 245/35ZR-19 (93Y) / 305/30ZR-20 (105Y).',
  width: 'Measure width without mirrors.',
  'passenger-volume': 'Round to the nearest whole cubic foot. Enter front/rear or front/middle/rear volumes in order, as in 54/43.',
  'cargo-volume': 'Round to whole cubic feet. Enter space behind each row from front to rear, as in 83/44. If any row is missing, use only the volume behind the rearmost row.',
  'quarter-mile': 'Enter time and trap speed, as in 13.7 @ 105 mph. The panel orders results by speed. At exactly 100 or 130 mph, the timed speed comes first.',
  'top-speed': 'Use gov ltd or redline ltd only for a top speed tested by C/D. For an estimate or manufacturer claim, choose C/D est or mfr claim without a limiting factor.',
  rollout: 'Enter the time omitted from the standing-start results in seconds, as in 0.3. The panel adds the linked 1-ft rollout explanation.',
  'sound-idle': 'Include Interior Sound only for tests on the CPG east-west straight. Report dBA and sone at idle and 70 mph, and dBA alone at full throttle.',
  'epa-electricity': 'For plug-in hybrids only, enter the combined gasoline and electricity rating in MPGe. Keep the gasoline ratings in mpg on the Combined/City/Highway line.',
  'epa-range': 'Use the EPA electric range in miles. For a plug-in hybrid, report the distance on electricity alone.',
  'average-dc-rate': 'Include only if tested. Use the average charging rate from 10% to 90% state of charge.',
  'dc-charge-time': 'Include only if tested. Enter the minutes required to charge from 10% to 90%.',
}

const firstDriveNotes: Record<string, string> = {
  'zero-hundred': 'Leave the 100-mph estimate blank if the estimated quarter-mile time is quicker.',
  'quarter-mile': 'Enter the estimated time in seconds. Omit the 100-mph estimate if the quarter-mile estimate is quicker.',
  rollout: 'Leave this blank for First Drive. The panel omits the rollout note for estimated acceleration times.',
  'curb-weight': 'Choose C/D est for an estimated curb weight. Use an en dash for a range, as in 5100–5250.',
}

const highwayNotes = {
  gasoline: {
    driving: 'Include only if tested. Enter measured fuel economy at 75 mph in mpg.',
    range: 'Include only if tested. Multiply tank capacity in gallons by the mpg measured at 75 mph. Round down to the nearest 10 miles.',
  },
  electric: {
    driving: 'Include only if tested. Enter measured efficiency at 75 mph in MPGe.',
    range: 'Include only if tested. Round the measured electric range down to the nearest whole mile.',
  },
  phev: {
    driving: 'Include only if tested. Enter EV mode first with both units, as in 36 MPGe/28 mpg. In the HTML editor, label the pair “75-mph Highway Driving, EV/Hybrid Mode.”',
    range: 'Include only if tested. Round EV range down to a whole mile and hybrid range down to the nearest 10 miles. In the HTML editor, label the pair “75-mph Highway Range, EV/Hybrid Mode.”',
  },
  mixed: {
    driving: 'Include only tested figures. Specify mpg for gasoline or hybrid mode and MPGe for electric mode. For a plug-in hybrid, list EV mode first.',
    range: 'Include only tested figures. Round electric range down to a whole mile and gasoline or hybrid range down to a 10-mile increment.',
  },
}

export const fieldGuidance = (id: string, panel: PanelType, options: PowertrainVariant[] = []) => {
  if (panel === 'firstDrive' && firstDriveNotes[id]) return firstDriveNotes[id]
  if (id !== 'highway-driving' && id !== 'highway-range') return notes[id]

  const modes = new Set(options.map(option => {
    if (option.type === 'electric') return 'electric'
    if (option.type === 'hybrid' && option.plugInHybrid) return 'phev'
    return 'gasoline'
  }))
  const mode = modes.size > 1 ? 'mixed' : [...modes][0] ?? 'gasoline'
  return highwayNotes[mode][id === 'highway-driving' ? 'driving' : 'range']
}
