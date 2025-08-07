import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ImageBackground,
  Image,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { getDatabase, ref, set } from "firebase/database";
import { app } from "../firebase";

const { width, height } = Dimensions.get("window");

export default function RegisterSchool() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    schoolName: "",
    udiseNo: "",
    principalMobile: "",
  });

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleRegister = async () => {
    if (!formData.schoolName || !formData.udiseNo || !formData.principalMobile) {
      Alert.alert("त्रुटी", "सर्व फील्ड भरा");
      return;
    }
    if (formData.udiseNo.length !== 11) {
      Alert.alert("त्रुटी", "UDISE 11 अंकी असावा");
      return;
    }
    if (formData.principalMobile.length !== 10) {
      Alert.alert("त्रुटी", "मोबाइल 10 अंकी असावा");
      return;
    }

    try {
      const db = getDatabase(app);
      await set(ref(db, `schools/${formData.udiseNo}`), {
        ...formData,
        password: formData.principalMobile,
      });

      Alert.alert("✅ यशस्वी", "शाळा नोंदणी पूर्ण झाली", [
        { text: "OK", onPress: () => router.push("/login") },
      ]);
    } catch (e) {
      Alert.alert("त्रुटी", "डेटा सेव्ह करण्यात अडचण");
    }
  };

  return (
    <ImageBackground
      source={require("../assets/pink-bg.png")} // गुलाबी बॅकग्राउंड इमेज
      style={styles.bg}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>🏫 शाळा नोंदणी</Text>

          <TextInput
            style={styles.input}
            placeholder="शाळेचे नाव"
            value={formData.schoolName}
            onChangeText={(v) => handleChange("schoolName", v)}
          />
          <TextInput
            style={styles.input}
            placeholder="UDISE No (11 digits)"
            keyboardType="numeric"
            maxLength={11}
            value={formData.udiseNo}
            onChangeText={(v) => handleChange("udiseNo", v)}
          />
          <TextInput
            style={styles.input}
            placeholder="मुख्याध्यापक मोबाइल (Password)"
            keyboardType="numeric"
            maxLength={10}
            value={formData.principalMobile}
            onChangeText={(v) => handleChange("principalMobile", v)}
          />

          <TouchableOpacity style={styles.button} onPress={handleRegister}>
            <Text style={styles.buttonText}>नोंदणी करा</Text>
          </TouchableOpacity>

          {/* खाली शाळेचे चित्र */}
          <Image
            source={require("../assets/school.png")} // तुझ्या प्रोजेक्टमध्ये school.png ठेव
            style={styles.schoolImage}
            resizeMode="contain"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#f9a8d4", // गुलाबी शेड
  },
  container: {
    padding: 20,
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: "#fff",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    backgroundColor: "#fff",
    width: "90%",
  },
  button: {
    backgroundColor: "#ec4899",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    width: "90%",
    marginTop: 10,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  schoolImage: {
    marginTop: 30,
    width: width * 0.7,
    height: height * 0.25,
  },
});
