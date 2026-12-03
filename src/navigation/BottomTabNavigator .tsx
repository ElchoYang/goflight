import { View, Pressable, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TabIcon } from '../components/TabIcon';
import { BottomTabParamList } from './types';

import HomeScreen from '../screens/HomeScreen';
import FlightListScreen from '../screens/Flights/FlightListScreen';
import MyTripsScreen from '../screens/MyTripsScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Bottom = createBottomTabNavigator<BottomTabParamList>();

export default function BottomTabNavigator() {
  return (
    <Bottom.Navigator
      screenOptions={({ navigation }) => ({
        headerTitleAlign: 'center',
        headerStyle: {
          backgroundColor: '#1981ef',
          padding: 8,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        headerLeftContainerStyle: { paddingLeft: 12 },
        // headerLeft: () => (
        //   <Pressable
        //     style={styles.buttonBack}
        //     onPress={() => navigation.goBack()}
        //   >
        //     <Ionicons name="arrow-back" color="#4F8EF7" />
        //   </Pressable>
        // ),
      })}
    >
      <Bottom.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerShown: false,
          title: 'Home',
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="home" focused={focused} />
          ),
        }}
      />
      <Bottom.Screen
        name="FlightList"
        component={FlightListScreen}
        options={({ navigation }) => ({
          title: 'Flights',
          tabBarLabel: 'Flights',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="airplane" focused={focused} />
          ),
          headerRightContainerStyle: { paddingRight: 8 },
          headerRight: props => (
            <View style={styles.buttonLeft}>
              <Pressable style={styles.buttonBack} onPress={() => {}}>
                <Ionicons name="apps-outline" color="#4F8EF7" />
              </Pressable>
            </View>
          ),
        })}
      />
      <Bottom.Screen
        name="MyTrips"
        component={MyTripsScreen}
        options={{
          title: 'My Trips',
          tabBarLabel: 'My Trips',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="briefcase" focused={focused} />
          ),
        }}
      />
      <Bottom.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="person" focused={focused} />
          ),
        }}
      />
    </Bottom.Navigator>
  );
}
const styles = StyleSheet.create({
  buttonLeft: { marginLeft: 8 },
  buttonBack: {
    borderRadius: 12,
    padding: 6,
    backgroundColor: '#c5f3fd',
  },
});
