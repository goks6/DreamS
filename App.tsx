// App.tsx

import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import StartScreen from "./app/StartScreen";
import RegisterSchool from "./app/RegisterSchool";

export type RootStackParamList = {
  StartScreen: undefined;
  RegisterSchool: undefined;
  HeadmasterLogin: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="StartScreen" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="StartScreen" component={StartScreen} />
        <Stack.Screen name="RegisterSchool" component={RegisterSchool} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
