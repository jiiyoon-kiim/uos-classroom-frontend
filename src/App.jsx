import { useRef, useState } from "react";
import "./App.css";
import { searchClassrooms } from "./services/classroomApi.js";



const timeOptions = Array.from({ length: 55 }, (_, index) => {
  const minutes = 9 * 60 + index * 10;
  const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
  const minute = String(minutes % 60).padStart(2, "0");
  return hour + ":" + minute;
});

function App() {
  const [building, setBuilding] = useState("all");
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date())
  );
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  
  const port = useRef(null);
  const [boardStatus, setBoardStatus] = useState("");
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  async function displayOnBoard(data) {
    if (!port.current) return;
    let writer;
    try {
      writer = port.current.writable.getWriter();
      const command = data?.buildings
        ? "ALL " + ["it", "future", "law", "jeonnong", "changgong"]
          .map(key => data.buildings.find(item => item.building === key)?.ledColor[0] ?? "-")
          .join("")
        : data && data.ledColor !== "OFF" ? data.building + " " + data.ledColor : "OFF";
      await writer.write(new TextEncoder().encode(command + "\n"));
      setBoardStatus(command === "OFF" ? "모형 소등 명령 전송" : data.buildingName + " 표시 명령 전송");
    } catch {
      const failed = port.current;
      port.current = null;
      setConnected(false);
      setBoardStatus("USB 연결을 확인한 뒤 다시 연결해 주세요.");
      writer?.releaseLock();
      writer = null;
      await failed?.close().catch(() => {});
    } finally {
      writer?.releaseLock();
    }
  }

  async function connectBoard() {
    if (!navigator.serial) {
      setBoardStatus("PC의 Chrome 또는 Edge에서 HTTPS 또는 localhost 주소로 열어 주세요.");
      return;
    }
    setConnecting(true);
    try {
      const selected = await navigator.serial.requestPort();
      await selected.open({ baudRate: 115200 });
      port.current = selected;
      setConnected(true);
      selected.addEventListener("disconnect", () => {
        if (port.current === selected) {
          port.current = null;
          setConnected(false);
          setBoardStatus("모형 USB 연결이 끊어졌습니다.");
        }
      }, { once: true });
      await new Promise(resolve => setTimeout(resolve, 1800));
      await displayOnBoard(result);
    } catch {
      setBoardStatus("USB 포트를 선택하고 시리얼 모니터를 닫은 뒤 다시 연결해 주세요.");
    } finally {
      setConnecting(false);
    }
  }

  async function handleSearch(event) {
    event.preventDefault();

    setError("");
    setResult(null);

    if (!building || !date || !startTime || !endTime) {
      setError("모든 검색 조건을 입력해 주세요.");
      return;
    }

    if (startTime >= endTime) {
      setError("종료시간은 시작시간보다 늦어야 합니다.");
      return;
    }

    setLoading(true);

    try {
      const data = await searchClassrooms({
        building,
        date,
        startTime,
        endTime,
      });

      setResult(data);
      await displayOnBoard(data);
    } catch (error) {
      await displayOnBoard(null);
      setError(error instanceof Error ? error.message : "학교 시간표 조회에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  }


  return (
    <main>
      <h1>서울시립대학교 강의실 찾기</h1>
      <p>시간을 선택해 전체 건물을 검색하거나 건물 하나를 선택하세요.</p>
      <p>빈 강의실 0~2개 빨강 · 3~5개 노랑 · 6개 이상 초록</p>
      <p>서울시립대 2026년 2학기 정규 주간 시간표 기준입니다. 휴·보강과 별도 예약은 현장에서 확인해 주세요.</p>


      <button type="button" disabled={connecting || loading || connected} onClick={connectBoard}>모형 USB 연결</button>
      <p role="status">{boardStatus}</p>
      <form onSubmit={handleSearch} noValidate>
        <div>
          <label htmlFor="building">건물 </label>
          <select
            id="building"
            value={building}
            onChange={(event) => setBuilding(event.target.value)}
          >
            <option value="" disabled>
              건물을 선택하세요
            </option>
            <option value="all">전체 건물</option>
            <option value="it">정보기술관</option>
            <option value="future">미래관</option>
            <option value="law">법학관</option>
            <option value="jeonnong">전농관</option>
            <option value="changgong">창공관</option>
          </select>
        </div>

        <div>
          <label htmlFor="date">이용 날짜 </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="startTime">시작시간 </label>
          <select
            id="startTime"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          >
            <option value="">시간 선택</option>
            {timeOptions.map((time) => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="endTime">종료시간 </label>
          <select
            id="endTime"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
          >
            <option value="">시간 선택</option>
            {timeOptions.map((time) => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={loading || connecting}>{loading ? "학교 시간표 조회 중…" : "강의실 찾기"}</button>
      </form>

      {error && (
        <p role="alert" style={{ color: "crimson" }}>
          {error}
        </p>
      )}

      <hr />

      <section aria-live="polite">
        <h2>검색 결과</h2>

        {result === null ? (
          <p>조건을 선택한 뒤 검색해 주세요.</p>
        ) : result.buildings ? (
          <div>
            <h3>전체 건물</h3>
            <p>{result.date} / {result.startTime} ~ {result.endTime}</p>
            <ul>
              {result.buildings.map(({ building, buildingName, rooms, ledColor }) => (
                <li key={building}>
                  <strong>{buildingName}</strong> · 빈 강의실 {rooms.length}개 · {({RED:"빨강", YELLOW:"노랑", GREEN:"초록"})[ledColor]}
                  {rooms.length > 0 && <div>{rooms.join(", ")}</div>}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div>
            <h3>{result.buildingName}</h3>
            <p>
              {result.date} / {result.startTime} ~ {result.endTime}
            </p>
            <p>빈 강의실 총 {result.rooms.length}개 · 모형 표시 {({RED:"빨강", YELLOW:"노랑", GREEN:"초록", OFF:"소등"})[result.ledColor]}</p>

            {result.rooms.length === 0 ? (
              <p>해당 조건에 맞는 강의실이 없습니다.</p>
            ) : (
              <ul>
                {result.rooms.map((room) => (
                  <li key={room}>{room}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <hr />

      <small>
        시간표 기준으로 정규수업이 없는 강의실을 안내하는 서비스입니다.
        실제 재실 여부나 사용 허가를 보장하지 않습니다.
      </small>
    </main>
  );
}

export default App;