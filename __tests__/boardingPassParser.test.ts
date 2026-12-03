import { parseBoardingPass } from '../src/services/boardingPassParser';

describe('boardingPassParser', () => {
  it('should parse URL query with flight id', () => {
    const result = parseBoardingPass('goflight://boarding?id=1&seat=12A');
    expect(result.success).toBe(true);
    expect(result.flightId).toBe('1');
    expect(result.flightNo).toBe('NH934');
    expect(result.seat).toBe('12A');
  });

  it('should parse URL query with flight number', () => {
    const result = parseBoardingPass('https://example.com/flight?flightNo=CA815');
    expect(result.success).toBe(true);
    expect(result.flightId).toBe('4');
    expect(result.flightNo).toBe('CA815');
  });

  it('should parse JSON payload', () => {
    const result = parseBoardingPass(JSON.stringify({ flightNo: 'CZ8101', seat: '14B' }));
    expect(result.success).toBe(true);
    expect(result.flightId).toBe('3');
    expect(result.seat).toBe('14B');
  });

  it('should parse raw flight number', () => {
    const result = parseBoardingPass('JL728');
    expect(result.success).toBe(true);
    expect(result.flightId).toBe('2');
  });

  it('should parse embedded flight number in IATA BCBP format', () => {
    const result = parseBoardingPass('M1DOE/JOHN            EABCDEF SZXNRT CZ 8101 123Y012A0001 100');
    expect(result.success).toBe(true);
    expect(result.flightId).toBe('3');
  });

  it('should return error on unrecognized barcode', () => {
    const result = parseBoardingPass('UNKNOWN_CODE_9999');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('should handle empty input', () => {
    const result = parseBoardingPass('');
    expect(result.success).toBe(false);
  });
});
