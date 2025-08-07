import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, Alert, Platform, Modal
} from 'react-native';
import {
  getDatabase, ref, set, onValue, remove, get, push
} from 'firebase/database';
import { app } from '../firebase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AddTeacher = () => {
  const [teacherData, setTeacherData] = useState({
    name: '',
    mobile: '',
    education: '',
    dateJoining: '',
    zpJoinDate: '',
    psJoinDate: '',
    schoolJoinDate: '',
    classTeacher: [],
    teacherNumber: '',
    teacherId: '',
  });
  const [teachers, setTeachers] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editKey, setEditKey] = useState('');
  const [udiseNo, setUdiseNo] = useState('');

  useEffect(() => {
    fetchUdiseNumber();
    const db = getDatabase(app);
    const teacherRef = ref(db, 'teachers');
    onValue(teacherRef, snapshot => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.keys(data).map(key => ({ ...data[key], firebaseKey: key }));
        setTeachers(list);
      }
    });
  }, []);

  const fetchUdiseNumber = async () => {
    const mobile = await AsyncStorage.getItem('mobile');
    if (!mobile) return;
    const db = getDatabase(app);
    const snapshot = await get(ref(db, 'schools'));
    if (snapshot.exists()) {
      const schools = snapshot.val();
      for (const [udise, school] of Object.entries(schools)) {
        if (school.principalMobile === mobile) {
          setUdiseNo(udise);
          return;
        }
      }
    }
  };

  useEffect(() => {
    if (teacherData.teacherNumber && udiseNo) {
      const padded = teacherData.teacherNumber.padStart(3, '0');
      const id = `${udiseNo}${padded}`;
      setTeacherData(prev => ({ ...prev, teacherId: id }));
    }
  }, [teacherData.teacherNumber, udiseNo]);

  const handleSubmit = async () => {
    const db = getDatabase(app);
    const key = teacherData.mobile;
    const refPath = ref(db, `teachers/${key}`);
    await set(refPath, teacherData);
    if (isEditing) {
      Alert.alert('✅ सुधारणा पूर्ण', 'शिक्षक माहिती अपडेट झाली');
    } else {
      Alert.alert(
        '✅ यशस्वी',
        `नवीन शिक्षक जतन झाले\n\nID: ${teacherData.teacherId}\nPassword: ${teacherData.teacherId}`
      );
    }
    setTeacherData({
      name: '', mobile: '', education: '', dateJoining: '', zpJoinDate: '', psJoinDate: '', schoolJoinDate: '', classTeacher: [], teacherNumber: '', teacherId: ''
    });
    setIsEditing(false);
    setEditKey('');
  };

  const handleEdit = (teacher: any) => {
    setTeacherData(teacher);
    setIsEditing(true);
    setEditKey(teacher.mobile);
  };

  const handleDelete = (mobile: string) => {
    Alert.alert('पुष्टी करा', 'तुम्हाला खात्री आहे का की शिक्षक माहिती हटवायची आहे?', [
      { text: 'रद्द करा', style: 'cancel' },
      {
        text: 'हटवा', style: 'destructive', onPress: async () => {
          const db = getDatabase(app);
          await remove(ref(db, `teachers/${mobile}`));
          Alert.alert('✅ हटवले', 'शिक्षक हटवले गेले');
        }
      }
    ]);
  };

  const toggleClassTeacher = (std: string) => {
    setTeacherData(prev => {
      const alreadySelected = prev.classTeacher.includes(std);
      const updated = alreadySelected
        ? prev.classTeacher.filter(c => c !== std)
        : [...prev.classTeacher, std];
      return { ...prev, classTeacher: updated };
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>👨‍🏫 शिक्षक नोंदणी</Text>

      <TextInput style={styles.input} placeholder="शिक्षक नाव" value={teacherData.name} onChangeText={t => setTeacherData(prev => ({ ...prev, name: t }))} />
      <TextInput style={styles.input} placeholder="मोबाईल नंबर" keyboardType="numeric" value={teacherData.mobile} onChangeText={t => setTeacherData(prev => ({ ...prev, mobile: t }))} />
      <TextInput style={styles.input} placeholder="शिक्षण" value={teacherData.education} onChangeText={t => setTeacherData(prev => ({ ...prev, education: t }))} />
      <TextInput style={styles.input} placeholder="शिक्षक क्रमांक (1-999)" keyboardType="numeric" value={teacherData.teacherNumber} onChangeText={t => setTeacherData(prev => ({ ...prev, teacherNumber: t }))} />
      <Text style={styles.autoId}>🆔 शिक्षक ID: {teacherData.teacherId || '---'}</Text>

      <Text style={styles.sectionLabel}>📚 शिक्षक वर्ग (बहुवर्ग निवड)</Text>
      <View style={styles.classGrid}>
        {[...Array(8)].map((_, i) => {
          const std = `${i + 1}`;
          const selected = teacherData.classTeacher.includes(std);
          return (
            <TouchableOpacity
              key={std}
              style={[styles.classBox, selected && styles.classSelected]}
              onPress={() => toggleClassTeacher(std)}
            >
              <Text style={[styles.classText, selected && { color: 'white' }]}>{std}वी</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
        <Text style={styles.saveText}>{isEditing ? '🔄 अपडेट करा' : '💾 साठवा'}</Text>
      </TouchableOpacity>

      <FlatList
        data={teachers}
        keyExtractor={item => item.mobile}
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <Text style={styles.itemText}>{item.name} ({item.teacherId})</Text>
            <Text style={styles.itemTextSmall}>📞 {item.mobile} | 🎓 {item.education}</Text>
            <Text style={styles.itemTextSmall}>📚 वर्ग: {(item.classTeacher || []).join(', ')}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleEdit(item)}><Text style={styles.edit}>✏️</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.mobile)}><Text style={styles.delete}>🗑️</Text></TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f0f9ff' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', padding: 10, borderRadius: 10, marginBottom: 10, backgroundColor: '#fff' },
  autoId: { fontSize: 16, fontWeight: '600', color: '#4f46e5', marginBottom: 10 },
  saveBtn: { backgroundColor: '#10b981', padding: 14, borderRadius: 10, alignItems: 'center', marginBottom: 20 },
  saveText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  itemCard: { backgroundColor: '#fff', padding: 12, marginBottom: 10, borderRadius: 10, elevation: 2 },
  itemText: { fontSize: 16, fontWeight: '600' },
  itemTextSmall: { fontSize: 14, color: '#6b7280' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8, gap: 20 },
  edit: { fontSize: 18, color: '#2563eb' },
  delete: { fontSize: 18, color: '#dc2626' },
  sectionLabel: { fontSize: 16, fontWeight: 'bold', marginTop: 10, marginBottom: 6 },
  classGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  classBox: {
    borderWidth: 1,
    borderColor: '#94a3b8',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f8fafc'
  },
  classSelected: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5'
  },
  classText: {
    fontSize: 14,
    color: '#1e293b'
  }
});

export default AddTeacher;
