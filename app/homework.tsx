import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';

export default function Homework() {
  const [homeworkText, setHomeworkText] = useState('');
  const [sending, setSending] = useState(false);
  const [students, setStudents] = useState([]);
  const [groupLink, setGroupLink] = useState('');
  const [editingGroup, setEditingGroup] = useState(false);

  // Load student list and group link from AsyncStorage
  useEffect(() => {
    const fetchData = async () => {
      const localData = await AsyncStorage.getItem('studentList');
      setStudents(localData ? JSON.parse(localData) : []);
      const savedLink = await AsyncStorage.getItem('classGroupLink');
      setGroupLink(savedLink || '');
    };
    fetchData();
  }, []);

  // Save group link to AsyncStorage
  const handleSaveGroupLink = async () => {
    if (!groupLink.startsWith('https://chat.whatsapp.com/')) {
      Alert.alert("कृपया WhatsApp group link योग्य पद्धतीने लिहा");
      return;
    }
    await AsyncStorage.setItem('classGroupLink', groupLink);
    setEditingGroup(false);
    Alert.alert("ग्रुप लिंक सेव्ह झाली!");
  };

  // WhatsApp group message utility (Expo Clipboard)
  const sendGroupWhatsApp = async (msg, groupLink) => {
    if (!groupLink || !groupLink.startsWith('https://chat.whatsapp.com/')) {
      Alert.alert("WhatsApp ग्रुप लिंक योग्य नाही!");
      return;
    }
    await Clipboard.setStringAsync(msg);
    Alert.alert(
      "Homework कॉपी झाले!",
      "Homework मेसेज copy केला आहे. आता WhatsApp ग्रुप उघडून paste करा.",
      [
        {
          text: "ग्रुप उघडा",
          onPress: () => {
            Linking.openURL(groupLink).catch(() => {
              Alert.alert("WhatsApp नाही उघडले", "फोनमध्ये WhatsApp install आहे का बघा.");
            });
          }
        },
        { text: "रद्द", style: "cancel" }
      ]
    );
  };

  // Send homework to all students (individual WhatsApp)
  const sendWhatsAppToAll = async () => {
    setSending(true);
    let sentCount = 0;
    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      let mobile = (s.motherMobile || s.fatherMobile || s.mobileNo || '').replace(/[^0-9]/g, '');
      if (mobile.length >= 10) {
        if (mobile.length === 10) mobile = '91' + mobile;
        const url = `https://wa.me/${mobile}?text=${encodeURIComponent(homeworkText)}`;
        await Linking.openURL(url);
        sentCount++;
      }
    }
    Alert.alert("Homework पाठवले!", `${sentCount} विद्यार्थ्यांना WhatsApp msg पाठवले`);
    setSending(false);
  };

  // Submit handler
  const handleSubmit = () => {
    if (!homeworkText.trim()) {
      Alert.alert('होमवर्क लिहा!');
      return;
    }
    Alert.alert(
      "कुठे पाठवायचे?",
      "WhatsApp वर पाठवण्यासाठी पर्याय निवडा",
      [
        {
          text: "विद्यार्थ्यांच्या नंबर वर",
          onPress: sendWhatsAppToAll,
        },
        {
          text: "Class Group वर",
          onPress: () => sendGroupWhatsApp(homeworkText, groupLink),
        },
        { text: "रद्द", style: "cancel" }
      ]
    );
  };

  return (
    <FlatList
      ListHeaderComponent={
        <View>
          <Text style={styles.heading}>✏️ Homework द्या</Text>
          <TextInput
            style={styles.input}
            multiline
            numberOfLines={5}
            value={homeworkText}
            onChangeText={setHomeworkText}
            placeholder="इथे Homework लिहा..."
          />
          <View style={styles.groupSection}>
            <Text style={{ color: '#607d8b', marginBottom: 10, fontWeight: 'bold' }}>
              Class WhatsApp Group लिंक:
            </Text>
            {editingGroup ? (
              <View>
                <TextInput
                  style={styles.groupInput}
                  value={groupLink}
                  onChangeText={setGroupLink}
                  placeholder="ग्रुप लिंक (उदा. https://chat.whatsapp.com/XXXXXXXXX)"
                />
                <TouchableOpacity
                  style={styles.saveGroupButton}
                  onPress={handleSaveGroupLink}
                >
                  <Text style={styles.saveGroupButtonText}>Save Link</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelGroupButton}
                  onPress={() => setEditingGroup(false)}
                >
                  <Text style={styles.saveGroupButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: '#009688', flex: 1 }}>
                  {groupLink
                    ? groupLink
                    : "लिंक नाही, Add करा"}
                </Text>
                <TouchableOpacity
                  style={styles.editGroupButton}
                  onPress={() => setEditingGroup(true)}
                >
                  <Text style={styles.editGroupButtonText}>
                    {groupLink ? "Edit" : "Add"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={styles.submitButton}
            activeOpacity={0.85}
            onPress={handleSubmit}
            disabled={sending}
          >
            <Text style={styles.submitButtonText}>{sending ? "Sending..." : "Submit"}</Text>
          </TouchableOpacity>
          <Text style={styles.listTitle}>विद्यार्थ्यांची यादी ({students.length})</Text>
        </View>
      }
      data={students}
      keyExtractor={(_, idx) => idx.toString()}
      renderItem={({ item }) => (
        <View style={styles.studentCard}>
          <Text style={{ color: '#4a148c', fontWeight: 'bold', fontSize: 15 }}>{item.studentName}</Text>
          <Text style={{ color: '#009688' }}>
            मोबाईल: {item.motherMobile || item.fatherMobile || item.mobileNo || 'नाही'}
          </Text>
        </View>
      )}
      ListFooterComponent={<View style={{ height: 40 }} />}
      contentContainerStyle={styles.container}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fffbe7',
    flexGrow: 1,
    padding: 14,
  },
  heading: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#d84315',
    textAlign: 'center',
    marginVertical: 12,
    backgroundColor: '#ffe0b2',
    borderRadius: 10,
    padding: 8,
    elevation: 2,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderColor: '#ffc107',
    borderWidth: 2,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
    minHeight: 70,
  },
  groupSection: {
    marginBottom: 18,
  },
  groupInput: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderColor: '#b2dfdb',
    borderWidth: 2,
    padding: 10,
    fontSize: 15,
    marginBottom: 10,
  },
  saveGroupButton: {
    backgroundColor: '#388e3c',
    borderRadius: 9,
    paddingVertical: 8,
    alignItems: 'center',
    marginBottom: 5,
  },
  cancelGroupButton: {
    backgroundColor: '#e57373',
    borderRadius: 9,
    paddingVertical: 8,
    alignItems: 'center',
    marginBottom: 5,
  },
  saveGroupButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  editGroupButton: {
    backgroundColor: '#ff9800',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginLeft: 10,
  },
  editGroupButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  submitButton: {
    backgroundColor: '#43a047',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#388e3c',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  listTitle: {
    fontSize: 16,
    color: '#6a1b9a',
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 5,
    textAlign: 'center',
  },
  studentCard: {
    backgroundColor: '#e3f2fd',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#2196f3',
    elevation: 1,
  },
});