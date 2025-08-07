// ✅ Fixed app/_layout.tsx for Expo Router

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { 
            backgroundColor: '#3b82f6',
          },
          headerTintColor: '#fff',
          headerTitleStyle: { 
            fontWeight: 'bold',
            fontSize: 18,
          },
          headerTitleAlign: 'center',
        }}
      >
        {/* Main Entry Point - Welcome Screen */}
        <Stack.Screen 
          name="index" 
          options={{ 
            title: "🌟 स्वागत",
            headerStyle: { backgroundColor: '#059669' },
            headerShown: false, // Welcome screen साठी header hide करा
          }} 
        />
<Stack.Screen 
  name="headmaster-login" 
  options={{ 
    title: "🎓 मुख्याध्यापक लॉगिन",
    headerStyle: { backgroundColor: '#2563EB' },
  }} 
/>

        {/* Remove duplicate login - index.js handles login */}

        <Stack.Screen 
          name="teacher-login" 
          options={{ 
            title: "👨‍🏫 शिक्षक लॉगिन",
            headerStyle: { backgroundColor: '#ea580c' },
          }} 
        />

        <Stack.Screen 
          name="register-school" 
          options={{ 
            title: "🏫 शाळा नोंदणी",
            headerStyle: { backgroundColor: '#7c3aed' },
          }} 
        />

        {/* Dashboard Screens */}
        <Stack.Screen 
          name="dashboard" 
          options={{ 
            title: "📊 डॅशबोर्ड",
            headerStyle: { backgroundColor: '#0ea5e9' },
          }} 
        />

        <Stack.Screen 
          name="schoolprofile" 
          options={{ 
            title: "👤 प्रोफाइल",
            headerStyle: { backgroundColor: '#6b7280' },
          }} 
        />

        <Stack.Screen 
          name="calendar" 
          options={{ 
            title: "📅 कॅलेंडर",
            headerStyle: { backgroundColor: '#10b981' },
          }} 
        />

        <Stack.Screen 
          name="add-teacher" 
          options={{ 
            title: "👨‍🏫 शिक्षक जोडा",
            headerStyle: { backgroundColor: '#f59e0b' },
          }} 
        />

        <Stack.Screen 
          name="general-register" 
          options={{ 
            title: "📖 जनरल रजिस्टर",
            headerStyle: { backgroundColor: '#8b5cf6' },
          }} 
        />

        <Stack.Screen 
          name="bonafide" 
          options={{ 
            title: "📜 बोनाफाईड दाखला",
            headerStyle: { backgroundColor: '#16a34a' },
          }} 
        />

        {/* Teacher Dashboard Routes */}
        <Stack.Screen 
          name="daily-attendance" 
          options={{ 
            title: "📝 उपस्थिती",
            headerStyle: { backgroundColor: '#059669' },
          }} 
        />
        
        <Stack.Screen 
          name="student-list" 
          options={{ 
            title: "👥 विद्यार्थी यादी",
            headerStyle: { backgroundColor: '#0ea5e9' },
          }} 
        />
        
        <Stack.Screen 
          name="studentprogressdashboard"
          options={{ 
            headerShown: false 
          }}
        />
        
        <Stack.Screen 
          name="student-info"
          options={{ 
            title: "👦 विद्यार्थी माहिती",
            headerStyle: { backgroundColor: '#6366f1' },
          }} 
        />
        
        <Stack.Screen 
          name="student-records"
          options={{ 
            title: "📒 विद्यार्थी नोंदी",
            headerStyle: { backgroundColor: '#8b5cf6' },
          }} 
        />
        
        <Stack.Screen 
          name="student-marks"
          options={{ 
            title: "⭐ विद्यार्थी गुण नोंद",
            headerStyle: { backgroundColor: '#f59e0b' },
          }} 
        />
        
        <Stack.Screen 
          name="student-useful-tables"
          options={{ 
            title: "📋 उपयुक्त तक्ते",
            headerStyle: { backgroundColor: '#10b981' },
          }} 
        />
        
        <Stack.Screen 
          name="marksheet"
          options={{ 
            title: "📜 गुणपत्रक",
            headerStyle: { backgroundColor: '#dc2626' },
          }}
        />
        
        <Stack.Screen 
          name="homework" 
          options={{ 
            title: "📚 गृहपाठ",
            headerStyle: { backgroundColor: '#7c3aed' },
          }} 
        />
        
        <Stack.Screen 
          name="timetable" 
          options={{ 
            title: "📅 वेळापत्रक",
            headerStyle: { backgroundColor: '#0891b2' },
          }} 
        />
        
        <Stack.Screen 
          name="notices" 
          options={{ 
            title: "📢 सूचना",
            headerStyle: { backgroundColor: '#ea580c' },
          }} 
        />
        
        <Stack.Screen 
          name="yearly-plan" 
          options={{ 
            title: "📆 वार्षिक नियोजन",
            headerStyle: { backgroundColor: '#16a34a' },
          }} 
        />
        
        <Stack.Screen 
          name="monthly-plan" 
          options={{ 
            title: "🗓️ मासिक नियोजन",
            headerStyle: { backgroundColor: '#0d9488' },
          }} 
        />
        
        <Stack.Screen 
          name="checkpoints" 
          options={{ 
            title: "📍 टाचन",
            headerStyle: { backgroundColor: '#db2777' },
          }} 
        />

        {/* Poshan Nested Routes */}
        <Stack.Screen 
          name="poshan" 
          options={{ 
            headerShown: false,
          }} 
        />
      </Stack>
    </>
  );
}