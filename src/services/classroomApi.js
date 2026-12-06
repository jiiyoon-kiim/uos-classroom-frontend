const base = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
const names = { it: "정보기술관", future: "미래관", law: "법학관", jeonnong: "전농관", changgong: "창공관" };

async function get(path) {
  const response = await fetch(base + path);
  if (!response.ok) throw new Error("강의실 서버 응답을 확인해 주세요.");
  return response.json();
}

export async function searchClassrooms({ building, date, startTime, endTime }) {
  const buildings = await get("/buildings");
  const selected = buildings.find(item => item.name === names[building]);
  if (!selected) throw new Error("선택한 건물이 서버에 등록되어 있지 않습니다.");
  const params = new URLSearchParams({ buildingId: selected.id, date, startTime, endTime });
  const [classrooms, status] = await Promise.all([
    get("/classrooms/available?" + params),
    get("/buildings/" + selected.id + "/availability?" + params),
  ]);
  return {
    building, ledColor: status.totalClassrooms > 0 ? status.ledColor : "OFF", buildingName: selected.name, date, startTime, endTime,
    rooms: classrooms.filter(room => room.available).map(room => room.roomNumber),
  };
}