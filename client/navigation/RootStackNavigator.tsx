import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import WebViewScreen from "@/screens/WebViewScreen";

export type RootStackParamList = {
  WebView: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "none",
      }}
    >
      <Stack.Screen
        name="WebView"
        component={WebViewScreen}
      />
    </Stack.Navigator>
  );
}
