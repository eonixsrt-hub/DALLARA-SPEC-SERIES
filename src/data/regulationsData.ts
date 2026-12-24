export interface RuleClause {
  code: string;
  title: string;
  text: string;
}

export interface SportingSection {
  id: string;
  number: string;
  title: string;
  clauses: RuleClause[];
}

export interface PenaltyBand {
  label: string;
  code: string;
  summary: string;
  accent?: boolean;
}

export interface SeverityLevel {
  level: string;
  name: string;
  criteria: string;
  penalty: string;
}

export const FEATURE_POINTS_TABLE = [
  { pos: 'P1', pts: '30' },
  { pos: 'P2', pts: '24' },
  { pos: 'P3', pts: '18' },
  { pos: 'P4', pts: '14' },
  { pos: 'P5', pts: '11' },
  { pos: 'P6', pts: '9' },
  { pos: 'P7', pts: '6' },
  { pos: 'P8', pts: '3' },
  { pos: 'P9', pts: '1' },
  { pos: 'P10–P14', pts: '0' },
];

export const SPRINT_POINTS_TABLE = [
  { pos: 'P1', pts: '10' },
  { pos: 'P2', pts: '8' },
  { pos: 'P3', pts: '6' },
  { pos: 'P4', pts: '4' },
  { pos: 'P5', pts: '3' },
  { pos: 'P6', pts: '2' },
  { pos: 'P7', pts: '1' },
  { pos: 'P8–P14', pts: '0' },
];

export const SF23_REGULATIONS = [
  {
    code: 'SETUP',
    title: 'Open Setup',
    detail:
      'All cars run an Open Setup, allowing teams and drivers full freedom to build custom setups for each circuit.',
  },
  {
    code: 'FORMATION',
    title: 'Formation Lap (Warm-up Session)',
    detail:
      'Between Qualifying and Race Start, the warm-up session is used for a formation lap. Drivers exit the pits in grid order, limit speed to 100 mph / 161 kph, and line up in their designated grid spots.',
  },
  {
    code: 'QUALIFYING',
    title: 'Parc Fermé & Prohibited Nitro',
    detail:
      'Once a car leaves the track to set a fast lap, Parc Fermé applies: only Weight, Ride Height, and Anti-Lag may be adjusted. Nitro (OTS) is strictly prohibited in Qualifying — usage carries a 5-place grid penalty.',
  },
  {
    code: 'RACE',
    title: 'Nitro Deployment & Race Length',
    detail:
      'Race Nitro deployment is set to 0.1% multiplier to allow sustained strategic usage across the 45-minute Feature Race.',
  },
  {
    code: 'START',
    title: 'False Check Standing Start',
    detail:
      'Dallara Spec Series uses a false-check standing start. Jumping or bypassing the start triggers both the in-game penalty and an official Drive-Through Penalty.',
  },
];

export const FLAG_NOTICES = [
  {
    code: 'YELLOW',
    title: 'Local Yellow Sector',
    accent: '#EAB308',
    detail:
      'When a Yellow Flag occurs, "Yellow S[number]" (e.g. Yellow S1) is posted in GT7 game chat. Drivers entering that sector must lift off the throttle and may not overtake. Any illegal pass must be returned within 5 seconds or incurs a Drive-Through Penalty.',
  },
  {
    code: 'VSC',
    title: 'Virtual Safety Car',
    accent: '#F59E0B',
    detail:
      'Cars must slow to a maximum limit of 100 mph / 161 kph. Exceeding this speed limit for more than 3 seconds results in a Drive-Through Penalty. Overtaking is prohibited under all circumstances.',
  },
  {
    code: 'SC',
    title: 'Full Safety Car',
    accent: '#F59E0B',
    detail:
      'No overtaking under any circumstances while deployed. On the restart, the race leader controls when the pack accelerates. Drivers may not overtake until crossing the start/finish line.',
  },
  {
    code: 'RED',
    title: 'Red Flag',
    accent: '#E10600',
    detail:
      'Rarely deployed and reserved for major pile-ups or lobby disruptions. The lobby is paused and restarted with a standing grid start for the remaining number of laps.',
  },
];

export const PENALTY_BANDS: PenaltyBand[] = [
  {
    code: 'WARN',
    label: 'Warning · 0 Seconds',
    summary:
      'No-loss minor breach; one track-limit violation without advantage; minor breach with no opponent impact.',
  },
  {
    code: '3S',
    label: '3 Seconds',
    summary:
      'Third track-limit offence without advantage (and each subsequent); minor impeding; minor line change without danger; minor obstruction without time loss.',
  },
  {
    code: '5S',
    label: '5 Seconds',
    summary:
      'Light forcing off; minor denial of space or crowding; blocking without contact; multiple defensive moves / more than one direction change; abrupt direction change without contact; unlawful overtake or dive-bomb without contact; track limits used to overtake or defend; unlawful position gain or retention; unnecessary impeding; minor unsporting conduct; minor obstruction of lapped driver; minor unsafe rejoin without contact; unnecessary slowing without danger.',
  },
  {
    code: '10S',
    label: '10 Seconds',
    summary:
      'Medium forcing off; pushing opponent off track, grass, gravel, or run-off; denial of space despite right; closing on legitimate overtaker; direction change in braking zone; dangerous blocking or crowding; dive-bomb with significant danger; avoidable minor/medium collision; late-braking, uncontrolled steering, acceleration, braking, rejoin, lapping, or restart contact; unsafe rejoin with obstruction/contact; opponent forced to evade; ignoring blue-flag equivalent; failure to return unlawfully gained position; track-limit advantage retained; shortcut time gain; dangerous/erratic driving; dangerous driving with damaged car.',
  },
  {
    code: '15S',
    label: '15 Seconds',
    summary:
      'Heavy forcing off or crowding; avoidable severe collision; collision causing spin; significant vehicle damage; forced retirement; unsafe rejoin causing spin or significant damage; grossly negligent contact; brake-checking; deliberate blocking or forcing off; deliberate slowing to obstruct; repeated dangerous blocking/defending/impeding; multiple drivers endangered; dangerous conduct towards, or deliberate blocking of, a lapped driver; gross unsporting conduct; severe dangerous driving.',
  },
  {
    code: '20S',
    label: '20 Seconds',
    summary:
      'Grossly negligent collision; collision involving multiple affected drivers; severe ramming without proven race manipulation; deliberate forcing off or blocking with significant danger; repeated severe dangerous driving or collisions; multiple unsporting offences or serious breaches in one incident; deliberate slowing to influence a race.',
  },
  {
    code: '30S',
    label: '30 Seconds',
    summary:
      'Deliberate ramming, collision, spinning of opponent, or damage; retaliation collision; deliberate brake-check; deliberate race destruction or collision creation; forcing off with deliberate contact; deliberate manipulation of a battle or collision for a teammate; repeated deliberate misconduct; deliberately causing retirement.',
    accent: true,
  },
  {
    code: 'DSQ',
    label: 'Disqualification',
    summary:
      'Race-result manipulation; deliberate race destruction; repeated deliberate ramming or spinning; deliberate collision to manipulate the championship; repeated severe offences after 30s penalties; extremely dangerous conduct; repeated refusal to comply with steward decisions; proven race manipulation agreements. Does not cancel compensation owed.',
    accent: true,
  },
];

export const SEVERITY_LEVELS: SeverityLevel[] = [
  {
    level: 'S1',
    name: 'Minor',
    criteria: 'No contact, spin, damage, position loss, danger, or significant time impact.',
    penalty: '3–5s (§13)',
  },
  {
    level: 'S2',
    name: 'Moderate',
    criteria: 'Avoidable contact, speed loss, evasive action, brief track departure, no significant damage or spin.',
    penalty: '10s',
  },
  {
    level: 'S3',
    name: 'Severe',
    criteria: 'Contact causing spin, significant forcing off, multiple affected drivers, significant danger, or avoidable loss of control.',
    penalty: '15s',
  },
  {
    level: 'S4',
    name: 'Very Severe',
    criteria: 'Significant damage, forced repair stop, retirement as a direct consequence, gross negligence, or repeated dangerous conduct.',
    penalty: '20s',
  },
  {
    level: 'S5',
    name: 'Intentional',
    criteria: 'Deliberate ramming, spinning, collision, brake-checking, damage, or race manipulation.',
    penalty: '30s or DSQ',
  },
];

export const EVIDENCE_PRIORITY = [
  'Replay with multiple camera angles',
  'Replay clearly showing position and movement',
  'Video recording',
  'Timing and position data',
  'Individual recordings',
  'Screenshots',
  'Participant statements',
];

export const LIVERY_REGULATIONS = [
  {
    number: '01',
    zone: 'Side of Front Nose',
    requirement:
      'The FIA badge must be displayed on the side of the front nose, tucked just behind the wheel so it remains subtle from a distance.',
  },
  {
    number: '02',
    zone: 'Rear Wing',
    requirement:
      'The engine supplier logo or wordmark (Honda or Toyota) must appear clearly on the rear wing to identify the car manufacturer.',
  },
  {
    number: '03',
    zone: 'Lower Front Nose',
    requirement:
      'Both the engine supplier logo and the team logo must be placed at the lower end of the front nose, following real-world open-wheel standards.',
  },
  {
    number: '04',
    zone: 'Front Diffuser',
    requirement:
      'The engine manufacturer should be showcased on the front diffuser (e.g. "Powered By" + engine brand).',
  },
  {
    number: '05',
    zone: 'Tyres & Manufacturer',
    requirement:
      'Every car must run the same Japanese tyre manufacturer to preserve Dallara and Super Formula heritage. Only Toyota and Honda SF23 cars are permitted.',
  },
  {
    number: '06',
    zone: 'Seasonal Refresh',
    requirement:
      'Every team must make at least a subtle livery update ahead of each new season.',
  },
];

export const SPORTING_SECTIONS: SportingSection[] = [
  {
    id: 'sec-1',
    number: '§1',
    title: 'General Principles',
    clauses: [
      { code: '1.1', title: 'Responsibility', text: 'Each driver is responsible for controlling their car and for the driving actions they initiate.' },
      { code: '1.2', title: 'Control and Predictability', text: 'Drivers must maintain controlled, predictable, and reasonably safe conduct at all times.' },
      { code: '1.3', title: 'Avoidable Incidents', text: 'An incident is avoidable where a driver could have prevented contact, obstruction, or danger by taking a reasonable and regulation-compliant action.' },
      { code: '1.4', title: 'Right to Space', text: 'Being alongside another car does not automatically grant a right to a corner, position, or full track width. A right to space exists only under the criteria in this regulation.' },
      { code: '1.5', title: 'Equal Application', text: 'These rules apply equally to leaders, overtaking drivers, defending drivers, lapped drivers, teammates, and drivers outside the points.' },
      { code: '1.6', title: 'No Racing-Incident Immunity', text: 'An incident is not automatically exempt from penalty because it occurred during close racing. It is penalty-free only if no breach is established.' },
    ],
  },
  {
    id: 'sec-2',
    number: '§2',
    title: 'Definitions and Right to Space',
    clauses: [
      { code: '2.1', title: 'Vehicle Position', text: "Relative position is assessed using the cars' front and rear axles, vehicle length and width, longitudinal overlap, lateral overlap, and position relative to the apex." },
      { code: '2.2', title: 'Overlap', text: 'Overlap exists when the longitudinal areas of two cars intersect while the cars are laterally alongside one another. Mere proximity without longitudinal overlap does not establish a right to space.' },
      { code: '2.3', title: 'Alongside', text: "A car is considered sufficiently alongside for the basic overlap test when its front axle is at least level with the other car's rear axle and lateral overlap exists. This alone does not grant full cornering rights." },
      { code: '2.4', title: 'Inside Line', text: 'The inside line is the line with the shorter path to the apex.' },
      { code: '2.5', title: 'Outside Line', text: 'The outside line is the line with the longer path to the apex.' },
      { code: '2.6', title: 'Apex', text: 'The apex is the point or area where the chosen line is closest to the inside of the corner. Each element of a multi-apex corner or chicane is assessed separately.' },
      { code: '2.7', title: 'Racing Line', text: 'The racing line is a continuous, predictable, normal path through the corner. It may not be used as an excuse for a move that endangers a car already alongside.' },
      { code: '2.8', title: 'Established Right to Space', text: 'A right to space exists only where the overtaking driver is in control, follows a realistic and driveable line, stays within track limits (or does not gain an advantage by leaving them), establishes the required overlap in time, and does not manufacture a right through an uncontrolled dive-bomb.' },
    ],
  },
  {
    id: 'sec-3',
    number: '§3',
    title: 'Overtaking',
    clauses: [
      { code: '3.1', title: 'Inside Overtake', text: "An overtaking driver is entitled to sufficient space on the inside when: (a) the overtaking car's front axle reaches at least the level of the defending car's mirror before the apex; (b) the car remains under control; (c) the driver can complete the corner without uncontrolled track-limit violations; and (d) the line is realistic and not designed to force contact or an opponent off track." },
      { code: '3.2', title: 'Outside Overtake', text: "An overtaking driver is entitled to sufficient space on the outside when: (a) by the apex, the overtaking car's front axle is at least level with the defending car's front axle; (b) the car remains under control; (c) the line stays within track limits; and (d) the corner can be completed without forcing the opponent off track." },
      { code: '3.3', title: 'Chicanes', text: 'Each element of a chicane is assessed separately. A right to space in the first element does not automatically grant the inside line in the second. Neither driver may use an unlawful direction change to defend.' },
      { code: '3.4', title: 'Dive-Bombs', text: 'A dive-bomb is unlawful if required overlap is not achieved in time; entry speed makes a controlled cornering line impossible; the move forces the opponent off track; the driver leaves the track to execute the move; contact is caused by lack of control; or avoidable evasive action is forced. A late braking point alone is not an offence.' },
      { code: '3.5', title: 'Overtaking by Track Limits', text: 'Overtaking is unlawful if a driver leaves the track to gain a position, enable an overtake, retain an advantage, or passes a car off track and retains the position. The position must be returned.' },
    ],
  },
  {
    id: 'sec-4',
    number: '§4',
    title: 'Defending',
    clauses: [
      { code: '4.1', title: 'Number of Direction Changes', text: 'A driver may make no more than one deliberate direction change to defend a position. Normal racing-line adjustments, corrections during loss of control, and necessary evasive actions do not count.' },
      { code: '4.2', title: 'Multiple Defensive Moves', text: "Prohibited: moving left-right-left or right-left-right to block; repeatedly returning to the opponent's position; or changing the defensive line multiple times in response to the overtaking driver's movement." },
      { code: '4.3', title: 'Return to Racing Line', text: 'A driver may return to the racing line only if the path is clear, no opponent is endangered or forced off, no established overtaking right is denied, and the move is not a further defensive change. At least one car-width must be left to the track edge where restricting an opponent.' },
      { code: '4.4', title: 'Defence in the Braking Zone', text: 'After significant braking has begun, deliberate lateral movement to block an overtaker is prohibited, except following the natural racing line, correcting loss of control, or avoiding contact.' },
      { code: '4.5', title: 'Slipstream Defence', text: 'A driver may defend the slipstream with one early, predictable direction change, provided no car alongside is crowded and no abrupt or dangerous move is made.' },
      { code: '4.6', title: 'Blocking', text: 'Prohibited conduct includes multiple blocks, abrupt blocks, blocking in the braking zone, moving into a car alongside, or blocking through unpredictable line changes.' },
    ],
  },
  {
    id: 'sec-5',
    number: '§5',
    title: 'Collisions and Causation',
    clauses: [
      { code: '5.1', title: 'General', text: 'A collision is penalised where an avoidable breach by a driver causes contact. Assessed using position, overlap, speed, braking, steering, control, safe alternatives, and conduct before and after contact.' },
      { code: '5.2', title: 'Rear-End Contact', text: 'Normally attributed to the following driver unless the leading driver caused it through an unlawful action, such as an unexpected prohibited brake application or abrupt line change.' },
      { code: '5.3', title: 'Late-Braking Contact', text: 'A driver is liable where braking materially beyond a reasonable braking point causes loss of control, contact, crowding, or avoidable evasive action.' },
      { code: '5.4', title: 'Steering-Related Contact', text: 'A driver is liable for steering into an occupied area, failing to account for a car with an established right to space, uncontrolled steering, or deliberate closing.' },
      { code: '5.5', title: 'Acceleration-Related Contact', text: 'A driver is liable where uncontrolled acceleration, wheelspin, abrupt acceleration, or acceleration intended to force contact causes a collision or endangers a car alongside.' },
      { code: '5.6', title: 'Braking-Related Contact', text: 'A driver is liable for unnecessary abrupt braking, brake-checking, braking without a sporting reason to endanger a following car, or deliberate braking to provoke contact.' },
      { code: '5.7', title: 'No-Fault Contact', text: 'Contact is not penalised where both drivers are compliant, no avoidable breach is established, both have a legitimate position, or contact was unavoidable.' },
    ],
  },
  {
    id: 'sec-6',
    number: '§6',
    title: 'Forcing Off and Crowding',
    clauses: [
      { code: '6.1', title: 'Forcing Off', text: 'Occurs when an opponent has an established right to space, the responsible driver fails to leave space, and the opponent must leave the track or exceed track limits to avoid contact.' },
      { code: '6.2', title: 'Deliberate Forcing Off', text: 'Intentionally placing a car to force an opponent onto grass, gravel, run-off, beyond track limits, into collision risk, or into substantial loss of speed.' },
      { code: '6.3', title: 'Crowding', text: 'Failing to leave sufficient lateral space for an opponent with an established right to space at corner entry, apex, exit, or through a chicane.' },
      { code: '6.4', title: 'Denial of Space', text: 'A driver may not deliberately force an opponent outside track limits, onto an uncontrolled line, into collision risk, or into unnecessary evasive action.' },
    ],
  },
  {
    id: 'sec-7',
    number: '§7',
    title: 'Track Limits and Shortcuts',
    clauses: [
      { code: '7.1', title: 'Track Definition', text: 'The track is bounded by the white lines. A car is off track when no part of it is in contact with the track. Kerbs are not track unless expressly defined otherwise for a specific circuit.' },
      { code: '7.2', title: 'Track-Limit Offences', text: 'Leaving the track without justification, cutting a corner, completely leaving a kerb area, failing to negotiate a chicane, skipping part of the track, or gaining an advantage off track.' },
      { code: '7.3', title: 'Time Advantage', text: 'Time gained by leaving the track compared with a compliant route carries a 3-second time penalty.' },
      { code: '7.4', title: 'Position Advantage', text: 'Overtaking, retaining a position, defending an overtake, or preventing a legal pass by leaving the track carries a 5-second penalty.' },
      { code: '7.5', title: 'Returning a Position', text: 'An unlawfully gained position must be returned within two safe track sections. Failure results in additional time compensation.' },
      { code: '7.6', title: 'Repeated Track Limits', text: 'Without advantage: 1st offence warning, 2nd offence warning, 3rd offence 3s, each subsequent offence 3s. Advantage offences are penalised independently.' },
    ],
  },
  {
    id: 'sec-8',
    number: '§8',
    title: 'Rejoins and Loss of Control',
    clauses: [
      { code: '8.1', title: 'Rejoin Duty', text: 'Before rejoining, a driver must control speed, check traffic, ensure a safe return, avoid endangering cars on track, and avoid gaining a position via an unsafe rejoin.' },
      { code: '8.2', title: 'Unsafe Rejoin', text: "Returning without adequate clearance, entering an opponent's line, forcing braking or evasive action, causing contact, or entering at an inappropriate speed." },
      { code: '8.3', title: 'Rejoin Contact', text: 'Attributed to the returning driver unless the other driver caused it through a separate breach.' },
      { code: '8.4', title: 'Rejoin Spin', text: 'If a rejoin causes a spin, the responsible driver receives compensation for the affected driver plus the severity penalty.' },
      { code: '8.5', title: 'Loss of Control', text: 'Loss of control alone is not penalised. Drivers are penalised for avoidable contact, danger, uncontrolled return to traffic, or continued unsafe driving afterwards.' },
    ],
  },
  {
    id: 'sec-9',
    number: '§9',
    title: 'Unsporting and Dangerous Conduct',
    clauses: [
      { code: '9.1', title: 'Erratic Driving', text: 'Unpredictable direction changes, unnecessary heavy braking or acceleration, unjustified lane changes, or conduct that endangers other drivers.' },
      { code: '9.2', title: 'Brake-Checking', text: 'Intentional or unjustified abrupt braking to obstruct or endanger a following driver.' },
      { code: '9.3', title: 'Ramming', text: 'Deliberate or grossly negligent contact intended to force a driver off track, spin them, damage their car, slow them, or gain/defend a position.' },
      { code: '9.4', title: 'Retaliation', text: 'Deliberate action following prior contact or misconduct, including return-ramming, closing, brake-checking, blocking, spinning, or forcing off.' },
      { code: '9.5', title: 'Race Manipulation', text: "Agreements to affect results, deliberate slowing/blocking/collision for a teammate, deliberately causing incidents, or yielding to manipulate another driver's race." },
      { code: '9.6', title: 'Damaged Cars', text: 'A damaged car may continue only if controllable and not dangerous.' },
    ],
  },
  {
    id: 'sec-10',
    number: '§10',
    title: 'Lapped Traffic and Blue-Flag Conduct',
    clauses: [
      { code: '10.1', title: 'General', text: 'A lapped driver may defend only if they do not unnecessarily or dangerously obstruct the lapping driver.' },
      { code: '10.2', title: 'Blue-Flag Equivalent', text: 'The obligation to yield applies without requiring a flag display. Yield at the next safe opportunity.' },
      { code: '10.3', title: 'When to Yield', text: "Yield when the lapping driver has a clear passing opportunity, is substantially faster, and a safe yield is possible without interfering with the lapped driver's own battle." },
      { code: '10.4', title: 'Obstruction', text: 'Includes deliberate blocking, multiple defensive moves, forcing off, dangerous closing, unnecessary braking/slowing, contact, or track-limit defence.' },
      { code: '10.5', title: 'Lapping Driver', text: 'Must conduct a controlled pass without attempting a pass with insufficient overlap or pushing the lapped car off.' },
    ],
  },
  {
    id: 'sec-11',
    number: '§11',
    title: 'Penalty System',
    clauses: [
      { code: '11.1', title: 'Components', text: 'Component A: time compensation for actual time lost by affected driver(s). Component B: fixed additional penalty for the offence.' },
      { code: '11.2', title: 'Formula', text: 'TOTAL PENALTY = TIME COMPENSATION (A) + FIXED ADDITIONAL PENALTY (B).' },
      { code: '11.3', title: 'No Loss', text: 'If no time loss is proven, component A is zero. Component B remains applicable.' },
      { code: '11.4', title: 'Multiple Affected Drivers', text: 'Compensation is calculated separately for each affected driver and added together.' },
      { code: '11.5', title: 'Multiple Responsible Drivers', text: 'Each driver is assessed for their own breach. Shared responsibility applies only where each independently contributed.' },
      { code: '11.6', title: 'Applied to the Offender', text: 'Compensation is an adjustment for proven loss, not a discretionary reward. The fixed penalty is applied to the responsible driver.' },
    ],
  },
  {
    id: 'sec-12',
    number: '§12',
    title: 'Time Compensation (A)',
    clauses: [
      { code: '12.1', title: 'Actual Loss', text: 'Reflects proven actual time lost, not a theoretical maximum.' },
      { code: '12.2', title: 'Contact Loss', text: 'Includes speed loss, evasive action, spin, recovery, lost positions, required repair, and additional pit time caused by the incident.' },
      { code: '12.3', title: 'Repair Time', text: 'Additional repair time, pit entry/exit, and time driving with damage until repair, if solely required by the incident. Normal stops are excluded.' },
      { code: '12.4', title: 'Position Loss', text: 'Return the position if safe and possible; otherwise the proven time difference to restore it is compensated.' },
      { code: '12.5', title: 'Spin', text: 'Time from incident until controlled racing resumes, lost positions, required repairs, and recovery to normal pace.' },
      { code: '12.6', title: 'Forcing Off', text: 'Time off track, reduced speed, rejoin, lost positions, and damage.' },
      { code: '12.7', title: 'Advantage to Offender', text: 'Any proven time gained by the offender through the breach is also accounted for.' },
      { code: '12.8', title: 'Evidence Order', text: 'Replay timing → immediate before/after comparison → sector comparison → normal comparable-lap pace → comparable events → steward video analysis.' },
      { code: '12.9', title: 'No Double Compensation', text: 'The same actual loss is never counted twice. Component B is unaffected.' },
    ],
  },
  {
    id: 'sec-15',
    number: '§15',
    title: 'Multiple Offences',
    clauses: [
      { code: '15.1', title: 'Single Incident', text: 'Multiple breaches from one continuous action are treated as one incident, penalised by the highest proven principal offence.' },
      { code: '15.2', title: 'Separate Incidents', text: 'Independent incidents are penalised separately and added together.' },
      { code: '15.3', title: 'Aggravating Factors', text: 'Repeat offence, multi-driver danger, knowingly continuing dangerous conduct, ignoring warnings, preventing safe response, or causing extra damage increases severity by one level (capped at 30s unless DSQ).' },
      { code: '15.4', title: 'Repeat Penalties', text: '2nd same-type offence in race: +5s; 3rd: +10s; 4th: DSQ for dangerous/unsporting offences. Track limits are governed only by §7.6.' },
      { code: '15.5', title: 'No Double Penalty', text: 'The same actual loss is not compensated twice. Independent offences may still be added.' },
    ],
  },
  {
    id: 'sec-16',
    number: '§16',
    title: 'Evidence and Decisions',
    clauses: [
      { code: '16.1', title: 'Admissible Evidence', text: 'Replay footage, driver recordings, available telemetry, position data, timing, vehicle positions/movements, screenshots, and video recordings.' },
      { code: '16.2', title: 'Evidence Priority', text: '1. Multi-angle replay · 2. Clear single replay · 3. Video recording · 4. Timing/position data · 5. Individual recordings · 6. Screenshots · 7. Participant statements.' },
      { code: '16.3', title: 'Standard of Proof', text: 'A penalty is imposed only where the breach is clearly established by available evidence. If causation is unclear, no additional penalty is imposed.' },
      { code: '16.4', title: 'Required Penalty Record', text: 'Replay footage, recordings, telemetry, timing, position data, vehicle movements, screenshots, and witness statements.' },
    ],
  },
  {
    id: 'sec-17',
    number: '§17',
    title: 'Penalty Administration',
    clauses: [
      { code: '17.1', title: 'Authority', text: 'Stewards are responsible for reviewing incidents and applying this regulation.' },
      { code: '17.2', title: 'Calculation', text: 'Penalties may only be calculated under this regulation. Stewards may not invent arbitrary penalties outside the stated bands.' },
      { code: '17.3', title: 'Publication', text: 'Every penalty must be published with its reason and calculation.' },
      { code: '17.4', title: 'Appeal (24 Hours)', text: 'Appeals must be submitted within 24 hours of publication. Admissible only for new evidence, misread evidence, misapplied rule, calculation error, or penalty mismatch. Fixed-penalty amount appeals on correctly applied rules are not admissible.' },
      { code: '17.5', title: 'Finality', text: 'The decision is final after the appeal deadline expires or after the appeal decision is issued.' },
    ],
  },
];
