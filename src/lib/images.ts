/**
 * Free-licence photos from Unsplash (https://unsplash.com/license).
 * Replace with the client's own listing photos when going live.
 */
const u = (id: string) => `https://images.unsplash.com/${id}`;

export const img = {
  // Exteriors
  villaPool: u("photo-1613977257363-707ba9348227"),
  villaDusk: u("photo-1757524492552-d47a66a2b63e"),
  villaWhite: u("photo-1512917774080-9991f1c4c750"),
  houseModern: u("photo-1580587771525-78b9dba3b914"),
  houseLawn: u("photo-1706808849777-96e0d7be3bb7"),
  houseGlass: u("photo-1600596542815-ffad4c1539a9"),
  houseStone: u("photo-1722421492323-eaf9c401befe"),
  housePoolLawn: u("photo-1706808849780-7a04fbac83ef"),
  houseTwoStory: u("photo-1513584684374-8bab748fbf90"),
  houseConcrete: u("photo-1628744448840-55bdb2497bd4"),
  houseGreen: u("photo-1523217582562-09d0def993a6"),
  townhouseRow: u("photo-1625283518755-6047df2fb180"),
  townhouseWhite: u("photo-1598232973707-41b8faa2592c"),
  // Apartments & towers
  towerBalconies: u("photo-1545324418-cc1a3fa10c00"),
  towerGlass: u("photo-1624204386084-dd8c05e32226"),
  towerWhite: u("photo-1479839672679-a46483c0e7c8"),
  towerLowAngle: u("photo-1460317442991-0ec209397118"),
  towerPool: u("photo-1580041065738-e72023775cdc"),
  // Interiors
  livingBright: u("photo-1583847268964-b28dc8f51f92"),
  livingWhite: u("photo-1618221195710-dd6b41faaea6"),
  livingLeather: u("photo-1616047006789-b7af5afb8c20"),
  livingFireplace: u("photo-1600210491892-03d54c0aaf87"),
  livingWindow: u("photo-1600210492493-0946911123ea"),
  livingTv: u("photo-1628592102751-ba83b0314276"),
  kitchenWhite: u("photo-1600489000022-c2086d79f9d4"),
  kitchenMarble: u("photo-1556911220-bff31c812dba"),
  kitchenIsland: u("photo-1617228069096-4638a7ffc906"),
  kitchenGrey: u("photo-1588854337236-6889d631faa8"),
  kitchenBlack: u("photo-1600684388091-627109f3cd60"),
  bedroomWhite: u("photo-1616594039964-ae9021a400a0"),
  bedroomGrey: u("photo-1615874959474-d609969a20ed"),
  bedroomDark: u("photo-1560185893-a55cbc8c57e8"),
  bedroomBlue: u("photo-1618221118493-9cfa1a1c00da"),
  bedroomCozy: u("photo-1562438668-bcf0ca6578f0"),
  bathModern: u("photo-1584622650111-993a426fbf0a"),
  bathStone: u("photo-1763485956310-55f3c0e822d5"),
  bathTub: u("photo-1620626011761-996317b8d101"),
  bathWindow: u("photo-1733426107854-ee00a25d72a7"),
  homeOffice: u("photo-1613575831056-0acd5da8f085"),
  // Commercial
  officeTower: u("photo-1486406146926-c627a92ad1ab"),
  officeGlass: u("photo-1576731753569-3e93a228048c"),
  officeOpen: u("photo-1560264280-88b68371db39"),
  officeDusk: u("photo-1470075801209-17f9ec0cada6"),
  officeBlue: u("photo-1574958269340-fa927503f3dd"),
  // Land & aerial
  landField: u("photo-1495107334309-fcf20504a5ab"),
  landGreen: u("photo-1587745890135-20db8c79b027"),
  landAerial: u("photo-1465541064977-5a2d76b09f1f"),
  landHillside: u("photo-1764222233275-87dc016c11dc"),
  cityAerial: u("photo-1574320377594-45b10b980bed"),
  waterfront: u("photo-1594484208280-efa00f96fc21"),
  // People
  agent1: u("photo-1560250097-0b93528c311a"),
  agent2: u("photo-1573497019940-1c28c88b4f3e"),
  agent3: u("photo-1519085360753-af0119f7cbe7"),
  agent4: u("photo-1494790108377-be9c29b29330"),
  agent5: u("photo-1507003211169-0a1dd7228f2d"),
  agent6: u("photo-1573496359142-b8d87734a5a2"),
} as const;

/** Build a sized Unsplash URL (used where next/image is not). */
export function sized(src: string, w: number) {
  return `${src}?auto=format&fit=crop&w=${w}&q=75`;
}
