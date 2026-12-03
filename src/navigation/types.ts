import { Flight } from '../data/flights';
import { NavigatorScreenParams } from '@react-navigation/native';
export type SearchParams = {
  from: string;
  to: string;
  date: string;
  passengers: number;
};

export type BottomTabParamList = {
  Home: undefined;
  FlightList: undefined;
  MyTrips: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<BottomTabParamList>;
  SearchFlight: undefined;
  FlightResults: { searchParams?: SearchParams };
  FlightDetail: { id: string };
  Camera: undefined;
  BoardingPassScanner: undefined;
};

export type AppParamList = RootStackParamList & BottomTabParamList;
