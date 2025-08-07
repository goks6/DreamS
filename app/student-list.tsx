import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase, ref, get } from 'firebase/database';
import { app } from '../firebase';
import CheckBox from 'react-native-check-box';

const db = getDatabase(app);

export default function StudentList() {
  const [students, setStudents] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [allRegisterStudents, setAllRegisterStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState({});

  const fetchStudents = async () => {
    const localData = await AsyncStorage.getItem('studentList');
    setStudents(localData ? JSON.parse(localData) : []);
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchGeneralRegister = async () => {
    try {
      const snapshot = await get(ref(db, 'general-register'));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.entries(data).map(([id, s]) => ({
          id,
          studentName: s.studentName || '',
          motherName: s.motherName || '',
          dateOfBirth: s.dateOfBirth || '',
          currentClass: s.currentClass || '',
          division: s.division || '',
          category: s.category || '',
          motherMobile: s.motherMobile || '',
          fatherMobile: s.fatherMobile || s.mobileNo || '',
        }));
        setAllRegisterStudents(list);
        setSelectedStudents({});
      } else {
        setAllRegisterStudents([]);
      }
    } catch (error) {
      Alert.alert('त्रुटी', 'Firebase fetch failed');
      setAllRegisterStudents([]);
    }
  };

  const openModal = () => {
    fetchGeneralRegister();
    setSelectedStudents({});
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const handleSelect = (id) => {
    setSelectedStudents((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Delete student from local list
  const handleDeleteStudent = async (index) => {
    Alert.alert(
      "Delete Confirmation",
      "खात्री आहे का? हा विद्यार्थी कायमचा हटवला जाईल.",
      [
        { text: "रद्द करा", style: "cancel" },
        {
          text: "हो, हटवा",
          style: "destructive",
          onPress: async () => {
            const updatedList = [...students];
            updatedList.splice(index, 1);
            await AsyncStorage.setItem('studentList', JSON.stringify(updatedList));
            setStudents(updatedList);
            Alert.alert("हटवले!", "विद्यार्थी यादीतून हटवला");
          }
        }
      ]
    );
  };

  const handleSaveSelected = async () => {
    const selectedList = allRegisterStudents.filter((student) => selectedStudents[student.id]);
    if (selectedList.length === 0) {
      Alert.alert('कृपया विद्यार्थी निवडा');
      return;
    }

    const localData = await AsyncStorage.getItem('studentList');
    const existingList = localData ? JSON.parse(localData) : [];

    const newStudents = selectedList.filter((newStudent) =>
      !existingList.some((s) =>
        s.studentName === newStudent.studentName && s.dateOfBirth === newStudent.dateOfBirth
      )
    );

    const updatedList = [...existingList, ...newStudents];
    await AsyncStorage.setItem('studentList', JSON.stringify(updatedList));
    setStudents(updatedList);

    Alert.alert('सेव्ह झाले!', `${newStudents.length} विद्यार्थी सेव्ह झाले`);
    closeModal();
  };

  // मुख्य यादी
  const renderItem = ({ item, index }) => (
    <View style={styles.studentCard}>
      <Text style={styles.label}>
        <Text style={styles.icon}>👦 </Text>
        <Text style={styles.valueName}>{item.studentName}</Text>
      </Text>
      <Text style={styles.label}>
        आईचं नाव: <Text style={styles.valueMother}>{item.motherName}</Text>
      </Text>
      <Text style={styles.label}>
        जन्मतारीख: <Text style={styles.valueDate}>{item.dateOfBirth}</Text>
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.classLabel}>
          इयत्ता: <Text style={styles.valueClass}>{item.currentClass}</Text>
        </Text>
        <Text style={styles.divisionLabel}>
          तुकडी: <Text style={styles.valueDivision}>{item.division}</Text>
        </Text>
      </View>
      <Text style={styles.label}>
        जात संवर्ग: <Text style={styles.valueCategory}>{item.category}</Text>
      </Text>
      <Text style={styles.label}>
        <Text style={styles.icon}>📱</Text> आईचा मोबाईल: <Text style={styles.valueMobile}>{item.motherMobile}</Text>
      </Text>
      <Text style={styles.label}>
        <Text style={styles.icon}>📱</Text> वडिलांचा मोबाईल: <Text style={styles.valueMobile}>{item.fatherMobile}</Text>
      </Text>
      {/* Delete Button */}
      <TouchableOpacity
        style={styles.deleteButton}
        activeOpacity={0.8}
        onPress={() => handleDeleteStudent(index)}
      >
        <Text style={styles.deleteButtonText}>🗑️ Delete</Text>
      </TouchableOpacity>
    </View>
  );

  const renderRegisterItem = ({ item }) => (
    <View style={styles.registerCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <CheckBox
          isChecked={!!selectedStudents[item.id]}
          onClick={() => handleSelect(item.id)}
          checkedCheckBoxColor="#18b6f2"
          uncheckedCheckBoxColor="#d1d1d1"
        />
        <Text style={{ marginLeft: 8, fontWeight: 'bold', color: '#007a3d', fontSize: 16 }}>{item.studentName}</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: '#6c3483' }}>इयत्ता: {item.currentClass}</Text>
        <Text style={{ color: '#e67e22' }}>तुकडी: {item.division}</Text>
      </View>
      <Text style={{ color: '#1d8348' }}>जन्मतारीख: {item.dateOfBirth}</Text>
      <Text style={{ color: '#2874A6' }}>
        आईचा मोबाईल: <Text style={{ color: '#d35400' }}>{item.motherMobile}</Text>
        {" | "}
        वडिलांचा मोबाईल: <Text style={{ color: '#d35400' }}>{item.fatherMobile}</Text>
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>🎨 विद्यार्थ्यांची रंगीत यादी ({students.length}) 🎉</Text>
      <TouchableOpacity
        style={styles.addButton}
        activeOpacity={0.85}
        onPress={openModal}
      >
        <Text style={styles.addButtonText}>+ Add Student</Text>
      </TouchableOpacity>
      <FlatList
        data={students}
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderItem}
      />

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalHeading}>🌈 सर्व विद्यार्थी निवडा 🌈</Text>
            <FlatList
              data={allRegisterStudents}
              keyExtractor={(item) => item.id}
              renderItem={renderRegisterItem}
              style={{ maxHeight: 400 }}
            />
            <TouchableOpacity
              style={styles.saveButton}
              activeOpacity={0.85}
              onPress={handleSaveSelected}
            >
              <Text style={styles.saveButtonText}>💾 सेव्ह करा</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              activeOpacity={0.85}
              onPress={closeModal}
            >
              <Text style={styles.cancelButtonText}>✖️ रद्द करा</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6fdfb',
    padding: 10,
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 14,
    color: '#3f51b5',
    backgroundColor: '#d1c4e9',
    borderRadius: 12,
    padding: 10,
    borderWidth: 2,
    borderColor: '#8e44ad',
    elevation: 8,
    shadowColor: '#8e44ad',
  },
  addButton: {
    backgroundColor: '#ff9800',
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#e67e22',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  studentCard: {
    backgroundColor: '#fce4ec',
    padding: 15,
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#e91e63',
    elevation: 5,
    shadowColor: '#e91e63',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#5d4037',
  },
  icon: {
    fontSize: 18,
    color: '#18b6f2',
  },
  valueName: {
    fontWeight: 'bold',
    color: '#d32f2f',
    fontSize: 18,
  },
  valueMother: {
    color: '#7b1fa2',
    fontWeight: 'bold',
  },
  valueDate: {
    color: '#388e3c',
    fontWeight: 'bold',
  },
  classLabel: {
    color: '#1976d2',
    fontWeight: 'bold',
  },
  divisionLabel: {
    color: '#fbc02d',
    fontWeight: 'bold',
  },
  valueClass: {
    color: '#1976d2',
    fontWeight: 'bold',
  },
  valueDivision: {
    color: '#fbc02d',
    fontWeight: 'bold',
  },
  valueCategory: {
    color: '#e67e22',
    fontWeight: 'bold',
  },
  valueMobile: {
    color: '#388e3c',
    fontWeight: 'bold',
  },
  deleteButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 18,
    alignSelf: 'flex-end',
    marginTop: 10,
    elevation: 3,
    shadowColor: '#d32f2f',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(150, 70, 200,0.10)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fffde7',
    borderRadius: 22,
    padding: 18,
    width: '92%',
    maxHeight: '91%',
    borderWidth: 3,
    borderColor: '#8e44ad',
    elevation: 20,
    shadowColor: '#8e44ad',
  },
  modalHeading: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
    color: '#9b59b6',
    backgroundColor: '#e1bee7',
    borderRadius: 10,
    padding: 6,
    borderWidth: 2,
    borderColor: '#ab47bc',
  },
  registerCard: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    marginBottom: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#2196f3',
    elevation: 3,
    shadowColor: '#2196f3',
  },
  saveButton: {
    backgroundColor: '#43a047',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
    elevation: 3,
    shadowColor: '#388e3c',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  cancelButton: {
    backgroundColor: '#e53935',
    padding: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#d32f2f',
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 17,
    letterSpacing: 1,
  },
});