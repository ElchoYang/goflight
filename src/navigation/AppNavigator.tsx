import { StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
// 页面引入
import SearchFlightScreen from '../screens/SearchFlightScreen';
import FlightResultsScreen from '../screens/Flights/FlightResultsScreen';
import FlightDetailScreen from '../screens/Flights/FlightDetailScreen';
import CameraScreen from '../screens/Camera/CameraScreen';
import BoardingPassScannerScreen from '../screens/Camera/BoardingPassScannerScreen';

import { navigationRef } from './navigationRef';
import { RootStackParamList } from './types';
import BottomTabNavigator from './BottomTabNavigator ';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Root Navigation
export default function AppNavigator() {
  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerTitleAlign: 'center' }}>
        {/* 底部 Tab 主界面 */}
        <Stack.Screen
          name="MainTabs"
          component={BottomTabNavigator}
          options={{ headerShown: false }}
        />
        {/* 二级功能页面 */}
        <Stack.Screen
          name="SearchFlight"
          component={SearchFlightScreen}
          options={{ title: 'Search Flights' }}
        />
        <Stack.Screen
          name="FlightResults"
          component={FlightResultsScreen}
          options={{ title: 'Flight Results' }}
        />
        <Stack.Screen
          name="FlightDetail"
          component={FlightDetailScreen}
          options={{ title: 'Flight Details' }}
        />
        <Stack.Screen
          name="Camera"
          component={CameraScreen}
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="BoardingPassScanner"
          component={BoardingPassScannerScreen}
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
