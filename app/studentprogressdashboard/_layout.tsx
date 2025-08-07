import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export default function StudentProgressDashboardLayout() {
  const commonScreenOptions = {
    headerStyle: { backgroundColor: "#2563eb" },
    headerTintColor: "#fff",
    tabBarActiveTintColor: "#2563eb",
    tabBarInactiveTintColor: "#666",
    tabBarStyle: {
      paddingBottom: 5,
      height: 60,
    },
  };

  return (
    <Tabs screenOptions={commonScreenOptions}>
      <Tabs.Screen
        name="student-info"
        options={{
          title: "विद्यार्थी माहिती",
          tabBarLabel: "Info",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="student-marks"
        options={{
          title: "गुण",
          tabBarLabel: "Marks",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="star" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="DescriptiveNotes"
        options={{
          title: "नोंदी",
          tabBarLabel: "Notes",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="notebook" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="tables"
        options={{
          title: "तक्ते",
          tabBarLabel: "Tables",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="table" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}