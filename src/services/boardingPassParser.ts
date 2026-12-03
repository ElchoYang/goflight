import { flights, Flight } from '../data/flights';

export interface ParseResult {
  success: boolean;
  flight?: Flight;
  flightId?: string;
  flightNo?: string;
  seat?: string;
  passengerName?: string;
  raw: string;
  error?: string;
}

/**
 * 尝试通过航班号或 ID 匹配已有的航班数据
 */
function findFlight(identifier: string): Flight | undefined {
  const cleanId = identifier.trim().toUpperCase().replace(/\s+/g, '');
  return flights.find(f => {
    const fId = f.id.toUpperCase();
    const fNo = f.flightNo.toUpperCase().replace(/\s+/g, '');
    return fId === cleanId || fNo === cleanId;
  });
}

/**
 * 解析条形码/二维码内容
 * 支持：
 * 1. URL Scheme: goflight://boarding?id=1 或 ?flightNo=CA815&seat=12A
 * 2. JSON: {"id": "1", "seat": "12A"} 或 {"flightNo": "CA815"}
 * 3. 常见航班号格式: "CA815", "NH934", "CZ 8101"
 * 4. 基础 IATA BCBP (以 M1 开头): 尝试提取其中的航班代号
 */
export function parseBoardingPass(rawBarcode: string): ParseResult {
  const raw = (rawBarcode || '').trim();

  if (!raw) {
    return { success: false, raw, error: 'Empty barcode content' };
  }

  // 1. 尝试作为 JSON 解析
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const data = JSON.parse(raw);
      const candidate = data.id || data.flightId || data.flightNo || data.flightNumber || data.fn;
      if (candidate) {
        const flight = findFlight(String(candidate));
        if (flight) {
          return {
            success: true,
            flight,
            flightId: flight.id,
            flightNo: flight.flightNo,
            seat: data.seat ? String(data.seat) : undefined,
            passengerName: data.name ? String(data.name) : undefined,
            raw,
          };
        }
      }
    } catch {
      // 忽略 JSON 解析错误，进入下一项检查
    }
  }

  // 2. 尝试作为 URL / Deep link 解析
  if (raw.includes('://') || raw.startsWith('?') || raw.includes('?')) {
    try {
      // 提取 query 字符串
      const queryString = raw.includes('?') ? raw.split('?')[1] : '';
      const params = new URLSearchParams(queryString);

      const candidate = params.get('id') || params.get('flightId') || params.get('flightNo') || params.get('fn') || params.get('flight');
      if (candidate) {
        const flight = findFlight(candidate);
        if (flight) {
          return {
            success: true,
            flight,
            flightId: flight.id,
            flightNo: flight.flightNo,
            seat: params.get('seat') || undefined,
            passengerName: params.get('name') || undefined,
            raw,
          };
        }
      }
    } catch {
      // 忽略 URL 解析失败
    }
  }

  // 3. 尝试精确或模糊匹配航班号（例如 "CA815", "NH 934", "1"）
  const directFlight = findFlight(raw);
  if (directFlight) {
    return {
      success: true,
      flight: directFlight,
      flightId: directFlight.id,
      flightNo: directFlight.flightNo,
      raw,
    };
  }

  // 4. 扫描内容中可能嵌入了航班号（例如 IATA BCBP: M1DOE/JOHN EABCDEF SZXNRTCZ 8101...）
  for (const f of flights) {
    const compactNo = f.flightNo.replace(/\s+/g, '');
    const spacedNo = f.flightNo.replace(/([A-Za-z]+)(\d+)/, '$1 $2');
    const regex = new RegExp(`\\b(${compactNo}|${spacedNo})\\b`, 'i');
    if (regex.test(raw)) {
      return {
        success: true,
        flight: f,
        flightId: f.id,
        flightNo: f.flightNo,
        raw,
      };
    }
  }

  return {
    success: false,
    raw,
    error: 'Unrecognized boarding pass code. No matching flight found.',
  };
}
