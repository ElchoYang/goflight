export interface Flight {
  id: string;
  airline: string;
  flightNo: string;
  departure: string;
  arrival: string;
  duration: string;
  price: number;
}

export const flights: Flight[] = [
  {
    id: '1',
    airline: 'ANA',
    flightNo: 'NH934',
    departure: '08:30',
    arrival: '13:10',
    duration: '3h 40m',
    price: 320,
  },
  {
    id: '2',
    airline: 'JAL',
    flightNo: 'JL728',
    departure: '10:20',
    arrival: '15:10',
    duration: '3h 50m',
    price: 340,
  },
  {
    id: '3',
    airline: 'China Southern',
    flightNo: 'CZ8101',
    departure: '14:00',
    arrival: '18:30',
    duration: '3h 30m',
    price: 280,
  },
  {
    id: '4',
    airline: 'Air China',
    flightNo: 'CA815',
    departure: '16:40',
    arrival: '21:00',
    duration: '3h 20m',
    price: 300,
  },
];
