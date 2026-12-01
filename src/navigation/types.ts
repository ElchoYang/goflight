import { Flight } from '../data/flights';

export type SearchParams = {
  from: string;
  to: string;
  date: string;
  passengers: number;
}

export type BottomTabParamList = {
  HomeTab: undefined;
  FlightsTab: undefined;
  MyTripsTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  SearchFlight: undefined;
  FlightResults: { searchParams?: SearchParams };
  FlightDetail: {    flight: Flight;};
};

export type AppParamList = RootStackParamList & BottomTabParamList;
 
