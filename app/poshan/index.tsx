import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useRouter } from "expo-router";

export default function PoshanIndex() {
  const router = useRouter();

  const menuItems = [
        // 'daily-entry' चा पाथ 'daily-entry' असे बदलला आहे
    { title: "📝 दैनिक नोंद", path: "/poshan/daily-entry" }, // Changed from daily-entry
    // 'monthly-report' चा पाथ 'monthly-report' असे बदलला आहे
    { title: "📊 मासिक अहवाल", path: "/poshan/monthly-report" }, // Changed from monthly-report
    // 'stock-register' चा पाथ 'stock-register' असे बदलला आहे
    { title: "📜 स्टॉक रजिस्टर", path: "/poshan/stock-register" }, // Changed from stock-register
    // 'annual-report' चा पाथ 'annual-report' असे बदलला आहे
    { title: "📄 वार्षिक अहवाल", path: "/poshan/annual-report" }, // Changed from annual-report
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>पोषण आहार व्यवस्थापन</Text>

      {menuItems.map((item, index) => (
        <TouchableOpacity
          key={index}
          style={styles.button}
          onPress={() => router.push(item.path)}
        >
          <Text style={styles.buttonText}>{item.title}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fefce8" },
  header: { fontSize: 22, fontWeight: "bold", marginBottom: 20, textAlign: "center", color: "#365314" },
  button: {
    backgroundColor: "#4caf50",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});
