import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  Platform,
  Linking,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase, ref, get, set } from 'firebase/database';
import { app } from '../firebase';
import CheckBox from 'react-native-check-box';

const db = getDatabase(app);

function getMonthName(monthNum) {
  const months = [
    'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर',
    'डिसेंबर', 'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे'
  ];
  return months[monthNum - 1];
}

export default function DailyAttendance({ navigation }) {
  const [students, setStudents] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [historyModal, setHistoryModal] = useState(false);
  const [allRegisterStudents, setAllRegisterStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState({});
  const [attendance, setAttendance] = useState({});
  const [saving, setSaving] = useState(false);
  const [historyData, setHistoryData] = useState({});
  const [historyLoading, setHistoryLoading] = useState(false);

  // Load daily attendance student list from AsyncStorage
  const loadDailyList = async () => {
    const localData = await AsyncStorage.getItem('dailyAttendanceList');
    setStudents(localData ? JSON.parse(localData) : []);
    // Reset attendance
    if (localData) {
      const parsed = JSON.parse(localData);
      const attObj = {};
      parsed.forEach(s => attObj[s.id] = 'P');
      setAttendance(attObj);
    }
  };

  useEffect(() => {
    loadDailyList();
  }, []);

  // Modal: fetch names from general register - FIXED VERSION
  const fetchGeneralRegister = async () => {
    try {
      const snapshot = await get(ref(db, 'general-register'));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list = Object.entries(data).map(([id, s]) => ({
          id,
          // FIXED: Use fullName instead of studentName
          studentName: s.fullName || s.studentName || '',
          mobileNo: s.motherMobile || s.fatherMobile || s.mobileNo || '',
        }));
        setAllRegisterStudents(list);
        setSelectedStudents({});
        console.log('Fetched students:', list); // Debug log
      } else {
        setAllRegisterStudents([]);
        Alert.alert('माहिती', 'कोणतेही विद्यार्थी सापडले नाहीत');
      }
    } catch (error) {
      console.error('Firebase fetch error:', error);
      Alert.alert('त्रुटी', 'Firebase मधून डेटा आणताना त्रुटी झाली');
      setAllRegisterStudents([]);
    }
  };

  const openModal = () => {
    fetchGeneralRegister();
    setSelectedStudents({});
    setModalVisible(true);
  };

  const closeModal = () => setModalVisible(false);

  const handleStudentSelect = (id) => {
    setSelectedStudents(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Add selected students to daily list
  const handleAddStudents = async () => {
    const selectedList = allRegisterStudents.filter(stu => selectedStudents[stu.id]);
    if (selectedList.length === 0) {
      Alert.alert('कृपया विद्यार्थी निवडा');
      return;
    }

    // Avoid duplicates by studentName+id
    const localData = await AsyncStorage.getItem('dailyAttendanceList');
    const existingList = localData ? JSON.parse(localData) : [];
    const newStudents = selectedList.filter(newStu =>
      !existingList.some(s => s.id === newStu.id)
    );
    const updatedList = [...existingList, ...newStudents];
    await AsyncStorage.setItem('dailyAttendanceList', JSON.stringify(updatedList));
    setStudents(updatedList);

    const attObj = {};
    updatedList.forEach(s => attObj[s.id] = 'P');
    setAttendance(attObj);

    Alert.alert('सेव्ह झाले!', `${newStudents.length} विद्यार्थी सेव्ह झाले`);
    closeModal();
  };

  // Attendance marking
  const markAttendance = (id, status) => {
    setAttendance(prev => ({
      ...prev,
      [id]: status,
    }));
  };

  // WhatsApp messaging utility
  const sendWhatsApp = (mobile, msg) => {
    if (!mobile) return;
    let phoneNum = mobile.replace(/[^0-9]/g, "");
    if (phoneNum.length < 10) return;
    if (phoneNum.length === 10) phoneNum = '91' + phoneNum;
    const url = `https://wa.me/${phoneNum}?text=${encodeURIComponent(msg)}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("WhatsApp नाही उघडले", "फोनमध्ये WhatsApp install आहे का बघा.");
    });
  };

  // Save Attendance - FIXED VERSION
  const handleSaveAttendance = async () => {
    if (students.length === 0) {
      Alert.alert('त्रुटी', 'कोणतेही विद्यार्थी नाहीत');
      return;
    }

    setSaving(true);
    try {
      const absentList = students.filter(s => attendance[s.id] === 'A');
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${(today.getMonth()+1).toString().padStart(2,'0')}-${today.getDate().toString().padStart(2,'0')}`;
      
      const attSaveObj = {};
      students.forEach(s => {
        attSaveObj[s.id] = {
          name: s.studentName,
          status: attendance[s.id],
          mobileNo: s.mobileNo || '',
        };
      });
      
      await set(ref(db, `daily-attendance/${dateStr}`), attSaveObj);

      // WhatsApp absent students
      absentList.forEach(stu => {
        const msg = `तुमचा मुलगा/मुलगी (${stu.studentName}) आज शाळेत अनुपस्थित आहे. कृपया कारण सांगा.`;
        sendWhatsApp(stu.mobileNo, msg);
      });

      // Send absent list to Principal dashboard notice board
      await set(ref(db, `notice-board/absent/${dateStr}`), absentList.map(s => ({
        id: s.id, name: s.studentName
      })));

      Alert.alert("हजेरी सेव्ह झाली", `Present: ${students.length - absentList.length}, Absent: ${absentList.length}\n${absentList.length > 0 ? 'अनुपस्थित मुलांचे WhatsApp msg पाठवले!' : ''}`);
    } catch (error) {
      console.error('Save attendance error:', error);
      Alert.alert('त्रुटी', 'हजेरी सेव्ह करताना त्रुटी झाली');
    }
    setSaving(false);
  };

  // Attendance history logic - FIXED VERSION
  const openHistoryModal = async () => {
    if (students.length === 0) {
      Alert.alert('माहिती', 'पहिले विद्यार्थी add करा');
      return;
    }

    setHistoryLoading(true);
    setHistoryModal(true);

    try {
      // Last 12 months (including current)
      const now = new Date();
      const monthsArr = [];
      for (let i = 0; i < 12; i++) {
        let month = now.getMonth() + 1 - i;
        let year = now.getFullYear();
        if (month <= 0) {
          month = 12 + month;
          year = year - 1;
        }
        monthsArr.push({ month, year });
      }

      // Get all daily attendance records for last 12 months
      const snapshot = await get(ref(db, 'daily-attendance'));
      if (snapshot.exists()) {
        const data = snapshot.val();
        // Prepare month-wise summary
        const monthData = {};
        monthsArr.forEach(({ month, year }) => {
          const daysInMonth = [];
          Object.entries(data).forEach(([dateStr, stuObj]) => {
            const [dYear, dMonth, dDay] = dateStr.split('-').map(Number);
            if (dYear === year && dMonth === month) {
              daysInMonth.push({ date: dateStr, stuObj });
            }
          });

          // For each student, count 'P' in that month
          const attendanceCount = {};
          students.forEach(s => {
            attendanceCount[s.id] = { name: s.studentName, present: 0, total: 0 };
          });
          daysInMonth.forEach(({ stuObj }) => {
            Object.entries(stuObj).forEach(([id, record]) => {
              if (attendanceCount[id]) {
                attendanceCount[id].total += 1;
                if (record.status === 'P') attendanceCount[id].present += 1;
              }
            });
          });

          monthData[`${year}-${month}`] = {
            monthName: getMonthName(month),
            year,
            attendanceCount,
            days: daysInMonth.length,
          };
        });

        setHistoryData(monthData);
      } else {
        setHistoryData({});
      }
    } catch (err) {
      console.error('History fetch error:', err);
      setHistoryData({});
    }
    setHistoryLoading(false);
  };

  const closeHistoryModal = () => setHistoryModal(false);

  // Delete student from daily list
  const handleDeleteStudent = async (studentId, studentName) => {
    Alert.alert(
      'विद्यार्थी काढा',
      `${studentName} ला daily list मधून काढायचे आहे का?`,
      [
        { text: 'नाही', style: 'cancel' },
        { 
          text: 'होय', 
          style: 'destructive',
          onPress: async () => {
            try {
              const updatedList = students.filter(s => s.id !== studentId);
              await AsyncStorage.setItem('dailyAttendanceList', JSON.stringify(updatedList));
              setStudents(updatedList);
              
              // Remove from attendance state
              const newAttendance = { ...attendance };
              delete newAttendance[studentId];
              setAttendance(newAttendance);
              
              Alert.alert('काढले!', `${studentName} daily list मधून काढले`);
            } catch (error) {
              Alert.alert('त्रुटी', 'विद्यार्थी काढताना त्रुटी झाली');
            }
          }
        }
      ]
    );
  };

  // UI Rendering
  const renderStudentItem = ({ item }) => (
    <View style={styles.studentRow}>
      <View style={styles.studentInfo}>
        <Text style={styles.name}>{item.studentName}</Text>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => handleDeleteStudent(item.id, item.studentName)}
        >
          <Text style={styles.deleteBtnText}>🗑️</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.btnGroup}>
        <TouchableOpacity
          style={[
            styles.attBtn,
            attendance[item.id] === 'P' ? styles.presentBtn : styles.unselectedBtn,
          ]}
          onPress={() => markAttendance(item.id, 'P')}
        >
          <Text style={[
            styles.attBtnText,
            attendance[item.id] === 'P' ? styles.presentText : styles.unselectedText,
          ]}>P</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.attBtn,
            attendance[item.id] === 'A' ? styles.absentBtn : styles.unselectedBtn,
          ]}
          onPress={() => markAttendance(item.id, 'A')}
        >
          <Text style={[
            styles.attBtnText,
            attendance[item.id] === 'A' ? styles.absentText : styles.unselectedText,
          ]}>A</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Modal (Add students from general register)
  const renderRegisterItem = ({ item }) => (
    <View style={styles.registerRow}>
      <CheckBox
        isChecked={!!selectedStudents[item.id]}
        onClick={() => handleStudentSelect(item.id)}
        checkedCheckBoxColor="#18b6f2"
        uncheckedCheckBoxColor="#ccc"
      />
      <Text style={{ marginLeft: 10, fontWeight: 'bold', color: '#007a3d', fontSize: 16 }}>
        {item.studentName}
      </Text>
    </View>
  );

  // Modal (History)
  const renderHistoryMonth = () => {
    if (historyLoading) return <Text style={{ textAlign: 'center', margin: 15 }}>लोड होत आहे...</Text>;
    if (!historyData || Object.keys(historyData).length === 0) {
      return <Text style={{ textAlign: 'center', margin: 15 }}>हजेरी माहिती नाही</Text>;
    }

    return (
      <ScrollView style={{ maxHeight: 480 }}>
        {
          Object.entries(historyData).map(([key, monthObj], idx) => (
            <View key={key} style={styles.monthBox}>
              <Text style={styles.monthTitle}>{monthObj.monthName} {monthObj.year} ({monthObj.days} दिवस)</Text>
              {
                Object.values(monthObj.attendanceCount).map((stu, index) => (
                  <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
                    <Text style={styles.historyStuName}>{stu.name}</Text>
                    <Text style={styles.historyPresent}>Present: {stu.present} / {stu.total}</Text>
                  </View>
                ))
              }
            </View>
          ))
        }
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🗓️ Daily Attendance</Text>
      <TouchableOpacity
        style={styles.addButton}
        activeOpacity={0.85}
        onPress={openModal}
      >
        <Text style={styles.addButtonText}>+ Add Student</Text>
      </TouchableOpacity>
      {students.length === 0 ?
        <Text style={{ textAlign: 'center', color: '#e74c3c', marginTop: 30, fontSize: 17 }}>
          अजून विद्यार्थी add केले नाहीत!
        </Text> :
        <FlatList
          data={students}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderStudentItem}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      }
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <TouchableOpacity
          style={styles.saveButton}
          activeOpacity={0.85}
          onPress={handleSaveAttendance}
          disabled={saving || students.length === 0}
        >
          <Text style={styles.saveButtonText}>{saving ? "Saving..." : "💾 Save Attendance"}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.historyButton}
          activeOpacity={0.85}
          onPress={openHistoryModal}
        >
          <Text style={styles.saveButtonText}>📅 History</Text>
        </TouchableOpacity>
      </View>

      {/* Modal for add student */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalHeading}>🌈 सर्व विद्यार्थी निवडा 🌈</Text>
            {allRegisterStudents.length === 0 ? (
              <Text style={{ textAlign: 'center', margin: 20, fontSize: 16, color: '#e74c3c' }}>
                कोणतेही विद्यार्थी सापडले नाहीत
              </Text>
            ) : (
              <FlatList
                data={allRegisterStudents}
                keyExtractor={(item) => item.id}
                renderItem={renderRegisterItem}
                style={{ maxHeight: 400 }}
              />
            )}
            <TouchableOpacity
              style={styles.modalSaveButton}
              activeOpacity={0.85}
              onPress={handleAddStudents}
              disabled={allRegisterStudents.length === 0}
            >
              <Text style={styles.saveButtonText}>सेव्ह करा</Text>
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
      
      {/* Modal for history */}
      <Modal visible={historyModal} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalHeading}>महिन्यावारी हजेरी</Text>
            {renderHistoryMonth()}
            <TouchableOpacity
              style={styles.cancelButton}
              activeOpacity={0.85}
              onPress={closeHistoryModal}
            >
              <Text style={styles.cancelButtonText}>✖️ बंद करा</Text>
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
    backgroundColor: '#f0fff7',
    padding: 10,
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#009688',
    textAlign: 'center',
    margin: 10,
    backgroundColor: '#e0f7fa',
    borderRadius: 10,
    elevation: 4,
    shadowColor: '#009688',
    padding: 7,
    borderWidth: 2,
    borderColor: '#009688',
  },
  addButton: {
    backgroundColor: '#ff9800',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#ff9800',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  studentRow: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 10,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#009688',
    borderWidth: 2,
    borderColor: '#b2dfdb',
    justifyContent: 'space-between',
  },
  studentInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#6a1b9a',
    flex: 1,
  },
  deleteBtn: {
    backgroundColor: '#ffebee',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#e57373',
  },
  deleteBtnText: {
    fontSize: 16,
  },
  btnGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  attBtn: {
    borderRadius: 8,
    paddingHorizontal: 17,
    paddingVertical: 7,
    marginLeft: 5,
    marginRight: 5,
    borderWidth: 2,
    borderColor: '#009688',
  },
  attBtnText: {
    fontWeight: 'bold',
    fontSize: 18,
  },
  presentBtn: {
    backgroundColor: '#c8e6c9',
    borderColor: '#388e3c',
  },
  presentText: {
    color: '#388e3c',
  },
  absentBtn: {
    backgroundColor: '#ffcdd2',
    borderColor: '#d32f2f',
  },
  absentText: {
    color: '#d32f2f',
  },
  unselectedBtn: {
    backgroundColor: '#f5f5f5',
    borderColor: '#bdbdbd',
  },
  unselectedText: {
    color: '#757575',
  },
  saveButton: {
    backgroundColor: '#43a047',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 10,
    elevation: 3,
    shadowColor: '#388e3c',
    flex: 1,
    marginRight: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
    letterSpacing: 1,
  },
  historyButton: {
    backgroundColor: '#2196f3',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 10,
    elevation: 3,
    shadowColor: '#2196f3',
    flex: 1,
    marginLeft: 8,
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
  registerRow: {
    backgroundColor: '#e3f2fd',
    padding: 10,
    marginBottom: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#2196f3',
    elevation: 2,
    shadowColor: '#2196f3',
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalSaveButton: {
    backgroundColor: '#43a047',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
    elevation: 2,
    shadowColor: '#388e3c',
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
    fontSize: 16,
    letterSpacing: 1,
  },
  monthBox: {
    backgroundColor: '#e1bee7',
    marginBottom: 15,
    borderRadius: 12,
    padding: 10,
    borderWidth: 2,
    borderColor: '#9b59b6',
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6a1b9a',
    marginBottom: 4,
    textAlign: 'center',
  },
  historyStuName: {
    fontWeight: 'bold',
    color: '#007a3d',
    fontSize: 15,
  },
  historyPresent: {
    fontWeight: 'bold',
    color: '#388e3c',
    fontSize: 15,
  }
});