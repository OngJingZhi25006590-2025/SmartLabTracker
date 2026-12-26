type Point = [number, number]
type Shape = Point[] | [number, number, number, number]
type Place = [name: string, shape: Shape, code?: string]
type Floor = { outline: Shape; places: Place[] }
type FloorId = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'B3'

// Faculty floor plans checked against the latest user-linked Figma Make preview.
// B1 curved boundaries follow the rendered Figma polygons, rounded to 0.001 SVG units.
const floors: Record<FloorId, Floor> = {
  A1: { outline: [80,268,805,1010], places: [
    ['Office',[80,268,300,560]], ['Office',[300,268,577,440]], ['Office',[577,268,805,560]],
    ['Lobby',[300,445,577,738]], ['Exit to Block B',[80,560,300,605]], ['Bilik Kuliah 1',[80,605,300,855],'BK1'],
    ['The Cube',[577,605,805,855]], ['Exit',[577,560,805,605]], ['Stairs',[330,742,550,862]],
    ["Ladies' Toilet",[80,862,185,1010]], ["Men's Toilet",[185,880,300,1010]], ['Main Entrance',[330,875,550,1005]],
  ] },
  A2: { outline: [[80,262],[805,262],[805,490],[880,490],[880,625],[805,625],[805,1010],[80,1010],[80,690],[63,690],[63,600],[80,600]], places: [
    ['CCNA Lab',[85,262,305,515],'CCNA'], ['Makmal Mikro 2',[350,262,452,500],'MM2'], ['Makmal Lanjutan',[455,262,557,500],'ML'],
    ['Makmal Mikro 1',[600,262,805,510],'MM1'], ['Bridge Landing',[90,550,305,600]], ['Postgraduate Lounge',[105,605,305,870]],
    ['Stairs',[63,600,105,690]], ['Stairs',[805,490,880,625]], ['Void',[357,587,548,733]], ['Stairs',[410,780,500,878]],
    ['Foyer',[355,880,550,1005]], ["Ladies' Toilet",[85,872,185,930]], ['Surau (Ladies)',[85,930,235,1010]],
    ['Computer Technology Research Lab',[595,605,805,1010],'CTRL'],
  ] },
  A3: { outline: [90,262,830,1010], places: [
    ["Lecturer's Room",[90,262,830,400]], ["Lecturer's Room",[90,400,230,880]], ["Lecturer's Room",[665,400,830,490]],
    ['Seminar Room 2',[665,490,780,690],'BS2'], ["Lecturer's Room",[780,490,830,690]], ["Lecturer's Room",[665,690,830,880]],
    ['Foyer',[235,405,660,1005]], ['Void',[370,565,550,715]], ['Stairs',[415,790,500,880]], ['Seminar Room 1',[500,790,580,880],'BS1'],
    ["Men's Toilet",[95,885,190,940]], ['Surau (Men)',[95,940,250,1010]], ['Bilik Kuliah 2',[640,885,805,1010],'BK2'],
  ] },
  B1: { outline: [[200,145],[415,145],[415,130],[790,130],[790,145],[1000,145],[1000,290],[980,290],[980,335],[1000,335],[1000,565],[845,565],[845,590],[322,590],[322.354,589.778],[299.858,582.792],[277.979,574.064],[256.852,563.645],[236.608,551.601],[217.372,538.006],[199.261,522.943],[182.388,506.506],[166.856,488.796],[152.762,469.922],[140.192,450],[129.224,429.153],[119.926,407.51],[112.354,385.205],[106.556,362.374],[102.567,339.158],[100.411,315.701],[100.103,292.147],[101.643,268.641],[105.024,245.329],[110.222,222.354],[110,222],[200,222]], places: [
    ["Makmal Mikro 4",[305,210,355,292],"MM4"],
    ["Makmal Mikro 3",[358,210,410,292],"MM3"],
    ["Stairs",[415,130,470,185]],
    ["Entrance from KK8 Bus Stop",[470,130,520,185]],
    ["Makmal Mikro 5",[520,145,652,215],"MM5"],
    ["Men's Toilet",[520,215,652,292]],
    ["Ladies' Toilet",[485,320,640,378]],
    ["Bilik Teknikal",[485,378,640,432]],
    ["Lecturer Rooms",[780,145,1000,218]],
    ["Makmal Mikro 6",[780,218,1000,292],"MM6"],
    ["Exit to Block A",[880,292,1000,335]],
    ["Lecturer Rooms",[845,335,1000,450]],
    ["Meeting Room",[845,450,1000,565],"MR"],
    ["Landscape Courtyard",[[652,215],[810,215],[810,515],[690,515],[690,290],[652,290]]],
    ["Pondok",[715,445,785,495]],
    ["Side Entrance",[415,454,470,565]],
    ["Exit",[415,565,470,590]],
    ["Stairs",[540,470,610,545]],
    ["Lift",[475,480,535,540]],
    ["Dewan Kuliah 2",[[150,210],[302,210],[302,453.817],[209.599,454],[199.133,440.103],[189.68,425.498],[181.289,410.26],[174.002,394.465],[167.855,378.192],[162.88,361.525],[159.103,344.547],[156.541,327.343],[155.207,310.001],[155.11,292.609],[156.248,275.253],[158.617,258.022],[162.204,241.002],[166.991,224.28]],"DK2"],
    ["Landscape",[415,395,470,454]],
    ["Dewan Kuliah 1",[[415,454],[210,454.183],[220.037,465.835],[230.785,476.831],[242.201,487.13],[254.239,496.69],[266.853,505.474],[279.993,513.447],[293.606,520.578],[307.639,526.838],[322.037,532.203],[336.742,536.652],[337.152,590],[415,590]],"DK1"],
    ["Bilik Tutorial 5",[[163,236.335],[160.022,248.894],[157.697,261.595],[156.032,274.401],[155.032,287.277],[154.698,300.189],[155.032,313.101],[100.409,316],[100,300.189],[100.409,284.379],[101.634,268.611],[103.673,252.93],[106.52,237.379],[110.166,222]],"BT5"],
    ["Bilik Tutorial 4",[[155.032,313],[156.04,325.829],[157.718,338.588],[160.06,351.242],[163.06,363.755],[166.71,376.094],[171,388.225],[119.553,408],[114.3,393.146],[109.83,378.037],[106.157,362.714],[103.289,347.22],[101.235,331.597],[100,315.888]],"BT4"],
    ["Bilik Tutorial 3",[[171.534,388],[176.46,399.851],[182.003,411.428],[188.145,422.701],[194.872,433.638],[202.163,444.209],[210,454.386],[167.101,489],[157.505,476.539],[148.577,463.595],[140.34,450.202],[132.819,436.399],[126.032,422.222],[120,407.711]],"BT3"],
    ["Bilik Tutorial 2",[[209.869,454],[218.223,463.812],[227.079,473.172],[236.41,482.054],[246.192,490.434],[256.398,498.289],[267,505.597],[236.957,552],[223.975,543.051],[211.478,533.432],[199.5,523.171],[188.073,512.295],[177.23,500.834],[167,488.82]],"BT2"],
    ["Bilik Tutorial 1",[[266.961,505],[277.899,511.757],[289.174,517.928],[300.753,523.496],[312.606,528.445],[324.699,532.762],[337,536.435],[322.762,590],[307.7,585.502],[292.892,580.216],[278.379,574.156],[264.2,567.339],[250.394,559.782],[237,551.508]],"BT1"],
    ["Main Entrance",[650,505,840,588]],
  ] },
  B2: { outline: [70,140,940,735], places: [
    ["Lecturer's Room",[70,140,170,455]], ['Bilik Seminar 3',[70,490,170,590],'BS3'], ["Lecturer's Room",[70,590,170,735]],
    ['Toilet',[355,255,425,340]], ['Student Lounge',[355,385,590,535]], ['Stairs',[300,155,410,225]],
    ['Stairs',[300,580,410,650]], ['Stairs',[800,555,858,622]], ['Lift',[195,665,258,735]],
    ['Makmal Mikro 7',[450,140,940,240],'MM7'], ['Makmal Mikro 8',[780,240,940,535],'MM8'],
  ] },
  B3: { outline: [70,140,885,720], places: [
    ['Toilet',[430,205,510,305]], ['Stroustrup Lab 2',[430,305,510,450],'SL2'], ['Stroustrup Lab 1',[430,450,650,550],'SL1'],
    ['Bridge to Block A',[670,425,880,468]], ['Stairs',[172,205,288,275]], ['Stairs',[310,650,422,715]],
    ['Stairs',[738,470,880,532]], ['Lift',[170,660,282,715]],
  ] },
}
const floorIds = Object.keys(floors) as FloorId[]
const floorName = (id: FloorId) => `Block ${id[0]} · Level ${id[1]}`
const bridges: Partial<Record<FloorId, FloorId>> = { A1: 'B1', B1: 'A1', A2: 'B3', B3: 'A2' }
const toPoints = (shape: Shape): Point[] => {
  if (typeof shape[0] !== 'number') return shape as Point[]
  const [x, y, right, bottom] = shape as [number, number, number, number]
  return [[x,y],[right,y],[right,bottom],[x,bottom]]
}
const pointString = (shape: Shape) => toPoints(shape).map(([x,y]) => `${x},${y}`).join(' ')
const bounds = (points: Point[]) => {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1])
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}
// Area-weighted centers keep labels inside the curved lecture/tutorial rooms.
const labelPosition = (shape: Shape): Point => {
  const points = toPoints(shape)
  let area = 0, x = 0, y = 0
  points.forEach(([ax, ay], index) => {
    const [bx, by] = points[(index+1)%points.length]
    const cross = ax*by-bx*ay
    area += cross; x += (ax+bx)*cross; y += (ay+by)*cross
  })
  if (Math.abs(area) > .001) return [x/(3*area), y/(3*area)]
  const [left, top, right, bottom] = bounds(points)
  return [(left+right)/2, (top+bottom)/2]
}
const colors = {
  Lab: ['#d8e8ff', '#315f9f'], Teaching: ['#e8e2fb', '#66529c'],
  Amenities: ['#d8f1e8', '#317661'], Circulation: ['#f2f6fb', '#5f7893'], Other: ['#f9eed7', '#856021'],
}
function category(name: string): keyof typeof colors {
  if (/makmal|lab\b/.test(name.toLowerCase())) return 'Lab'
  if (/kuliah|tutorial|seminar|meeting/i.test(name)) return 'Teaching'
  if (/toilet|surau|landscape|pondok/i.test(name)) return 'Amenities'
  if (/foyer|lobby|exit|entrance|stairs|lift|bridge|void/i.test(name)) return 'Circulation'
  return 'Other'
}

// Extra POIs are clearly labelled simulation points rather than surveyed facilities.
for (const id of floorIds) {
  const [x,y]=({ A1:[440,650], A2:[450,550], A3:[600,750], B1:[450,250], B2:[520,650], B3:[560,600] } as Record<FloorId,Point>)[id]
  floors[id].places.push(['Water dispenser (sample)',[x-18,y-18,x+18,y+18],'W'])
}
export { floors, floorIds, floorName, bridges, toPoints, pointString, bounds, labelPosition, colors, category }
export type { Point, Shape, Place, Floor, FloorId }
