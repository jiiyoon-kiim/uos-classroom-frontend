const base = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
const buildings = {
  future: ["미래관", "33"], it: ["정보기술관", "19"], law: ["법학관", "20"],
  jeonnong: ["전농관", "1"], changgong: ["창공관", "4"],
};
let snapshot;
let pending;

// Halls have different identifiers in the space API and the timetable.
// Join spaces by building name; retain the complete room label (e.g. 107,8).
async function rows(path) {
  const response = await fetch(base + "/uos/" + path);
  if (!response.ok) throw new Error("학교 API 조회에 실패했습니다. 백엔드 연결과 인증키를 확인해 주세요.");
  const data = await response.json();
  if (!Array.isArray(data.INFO) || !data.INFO.length) throw new Error("학교 API에서 데이터를 받지 못했습니다.");
  return data.INFO;
}
async function load() {
  if (snapshot && Date.now() - snapshot.loaded < 600000) return snapshot;
  if (!pending) {
    pending = Promise.all([rows("buildings"), rows("timetable?year=2026&term=20")])
      .then(([spaces, courses]) => {
        const meetings = new Map();
        let count = 0;
        for (const course of courses) {
          if (String(course.YEAR) !== "2026" || course.TERM !== "2학기" || !course.CLASS_NM) continue;
          for (const segment of course.CLASS_NM.split(/,(?=[월화수목금토일]\[)/)) {
            const match = /^([월화수목금토일])\[([\d,]+)\]\/([^\s]+)$/.exec(segment.trim());
            if (!match) throw new Error("학교 시간표 형식이 바뀌었습니다. 빈 강의실을 확정할 수 없습니다.");
            const [, day, periods, location] = match;
            const slots = periods.split(",").map(Number);
            if (slots.some(period => period < 1 || period > 15)) {
              throw new Error("학교 시간표에 확인되지 않은 교시가 있습니다.");
            }
            const key = day + "/" + location;
            const occupied = meetings.get(key) || new Set();
            for (const period of slots) occupied.add(period);
            meetings.set(key, occupied);
            count++;
          }
        }
        if (!count) throw new Error("2026년 2학기 강의실 배정 정보를 확인할 수 없습니다.");
        snapshot = { spaces, meetings, loaded: Date.now() };
        return snapshot;
      }).finally(() => { pending = undefined; });
  }
  return pending;
}
function minutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
export async function searchClassrooms({ building, date, startTime, endTime }) {
  if (date < "2026-09-01" || date > "2026-12-14") throw new Error("2026년 2학기 수업 기간(9/1~12/14)을 선택해 주세요.");
  if (startTime < "09:00" || endTime > "18:00") throw new Error("현재 확인된 주간 교시 범위인 09:00~18:00에서 검색해 주세요.");
  const { spaces, meetings } = await load();
  if (building === "all") {
    const results = await Promise.all(Object.keys(buildings).map(key =>
      searchClassrooms({ building: key, date, startTime, endTime })
    ));
    return { buildingName: "전체 건물", date, startTime, endTime, buildings: results };
  }
  const [buildingName, code] = buildings[building];
  const day = "일월화수목금토"[new Date(date + "T12:00:00Z").getUTCDay()];
  const candidates = [...new Set(spaces.filter(row => row.BUILDING_NM === buildingName && row.SPCE_NM?.includes("강의실") && row.ROOM_NM).map(row => row.ROOM_NM.trim()))];
  if (!candidates.length) throw new Error("학교 공간 목록에서 이 건물의 강의실을 확인하지 못했습니다.");
  const start = minutes(startTime), end = minutes(endTime);
  const rooms = candidates.filter(room => {
    const periods = meetings.get(day + "/" + code + "-" + room) || [];
    for (const period of periods) {
      const from = (8 + period) * 60;
      if (from < end && from + 50 > start) return false;
    }
    return true;
  }).sort((a,b) => a.localeCompare(b,"ko",{numeric:true}));
  const ledColor = rooms.length >= 6 ? "GREEN" : rooms.length >= 3 ? "YELLOW" : "RED";
  return { building, buildingName, date, startTime, endTime, rooms, ledColor };
}
