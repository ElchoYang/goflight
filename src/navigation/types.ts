import { Flight } from '../data/flights';

export type RootStackParamList = {
  FlightList: undefined;
  FlightDetail: {
    flight: Flight;
  };
};
