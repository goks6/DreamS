// ✅ poshan/_layout.tsx - EXACT file structure match
import { Stack } from "expo-router";

export default function PoshanLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#f59e0b' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "पोषण आहार व्यवस्थापन",
        }}
      
      />

      {/* राउटची नावे फाईलच्या नावाशी (PascalCase) सुसंगत केली आहेत */}
      <Stack.Screen
        name="daily-entry" // Changed from daily-entry
        options={{
          title: "दैनिक नोंद",
        }}
      />

      <Stack.Screen
        name="monthly-report" // Changed from monthly-report
        options={{
          title: "मासिक अहवाल",
        }}
      />

      <Stack.Screen
        name="stock-register" // Changed from stock-register
        options={{
          title: "स्टॉक रजिस्टर",
        }}
      />

      <Stack.Screen
        name="annual-report" // Changed from annual-report
        options={{
          title: "वार्षिक अहवाल",
        }}
      />
    </Stack>
  );
}
