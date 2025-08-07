// ✅ teacher-dashboard.tsx - Updated with New Tabs
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase, ref, get } from 'firebase/database';
import { app } from '../firebase';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const TeacherDashboard = () => {
  const router = useRouter();
  const [teacherInfo, setTeacherInfo] = useState({
    name: '',
    teacherId: '',
    classTeacher: '',
    mobile: ''
  });
  const [studentCount, setStudentCount] = useState(0);

  useEffect(() => {
    loadTeacherInfo();
  }, []);

  const loadTeacherInfo = async () => {
    try {
      const name = await AsyncStorage.getItem('teacherName');
      const teacherId = await AsyncStorage.getItem('teacherId');
      const classTeacher = await AsyncStorage.getItem('teacherClass');
      const mobile = await AsyncStorage.getItem('teacherMobile');

      setTeacherInfo({
        name: name || '',
        teacherId: teacherId || '',
        classTeacher: classTeacher || '',
        mobile: mobile || ''
      });

      if (classTeacher) {
        const db = getDatabase(app);
        const studentsRef = ref(db, 'students');
        const snapshot = await get(studentsRef);
        if (snapshot.exists()) {
          const students = snapshot.val();
          const classStudents = Object.values(students).filter(
            (student: any) => student.currentClass === classTeacher
          );
          setStudentCount(classStudents.length);
        }
      }
    } catch (error) {
      console.error('Error loading teacher info:', error);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'तुम्हाला खात्री आहे की तुम्ही logout करू इच्छिता?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.multiRemove([
              'teacherId',
              'teacherMobile',
              'teacherName',
              'teacherClass',
              'userType'
            ]);
            router.replace('/');
          }
        }
      ]
    );
  };

  // ✅ Only ONE menuItems array, no duplicates!
  const menuItems = [
    {
      title: '📝 उपस्थिती',
      subtitle: 'दैनंदिन उपस्थिती नोंदवा',
      route: '/daily-attendance',
      color: '#3b82f6'
    },
    {
      title: '👥 विद्यार्थी यादी',
      subtitle: `इयत्ता ${teacherInfo.classTeacher} चे विद्यार्थी`,
      route: '/student-list',
      color: '#10b981'
    },
    {
      title: '👦 विद्यार्थी माहिती',
      subtitle: 'विद्यार्थ्यांची माहिती पहा',
      route: '/student-info',
      color: '#00bcd4'
    },
    {
      title: '📊 प्रगती अहवाल',
      subtitle: 'विद्यार्थ्यांची प्रगती',
      route: '/studentprogressdashboard',
      color: '#f59e0b'
    },
    {
      title: '📚 गृहपाठ',
      subtitle: 'गृहपाठ व्यवस्थापन',
      route: '/homework',
      color: '#8b5cf6'
    },
    {
      title: '📅 वेळापत्रक',
      subtitle: 'दैनंदिन वेळापत्रक',
      route: '/timetable',
      color: '#ec4899'
    },
    {
      title: '📢 सूचना',
      subtitle: 'शाळेच्या सूचना',
      route: '/notices',
      color: '#14b8a6'
    },
    {
      title: '📆 वार्षिक नियोजन',
      subtitle: 'शैक्षणिक वर्ष नियोजन',
      route: '/yearly-plan',
      color: '#f43f5e'
    },
    {
      title: '🗓️ मासिक नियोजन',
      subtitle: 'मासिक अभ्यासक्रम नियोजन',
      route: '/monthly-plan',
      color: '#0ea5e9'
    },
    {
      title: '📍 टाचन',
      subtitle: 'टाचन नोंदी',
      route: '/checkpoints',
      color: '#22c55e'
    }
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>स्वागत आहे,</Text>
          <Text style={styles.teacherName}>{teacherInfo.name}</Text>
          <Text style={styles.teacherInfo}>
            वर्ग शिक्षक: इयत्ता {teacherInfo.classTeacher} | विद्यार्थी: {studentCount}
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.idCard}>
        <Text style={styles.idCardTitle}>🆔 Teacher ID Card</Text>
        <View style={styles.idCardRow}>
          <Text style={styles.idCardLabel}>ID:</Text>
          <Text style={styles.idCardValue}>{teacherInfo.teacherId}</Text>
        </View>
        <View style={styles.idCardRow}>
          <Text style={styles.idCardLabel}>Mobile:</Text>
          <Text style={styles.idCardValue}>{teacherInfo.mobile}</Text>
        </View>
      </View>

      <View style={styles.menuGrid}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.menuItem, { backgroundColor: item.color + '20' }]}
            onPress={() => router.push(item.route)}
          >
            <Text style={styles.menuIcon}>{item.title.split(' ')[0]}</Text>
            <Text style={[styles.menuTitle, { color: item.color }]}> {item.title.substring(2)} </Text>
            <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    backgroundColor: '#7c3aed',
    padding: 20,
    paddingTop: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    color: '#e9d5ff',
    fontSize: 16,
  },
  teacherName: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 4,
  },
  teacherInfo: {
    color: '#e9d5ff',
    fontSize: 14,
    marginTop: 4,
  },
  logoutButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  logoutText: {
    color: '#7c3aed',
    fontWeight: '600',
  },
  idCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  idCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#374151',
  },
  idCardRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  idCardLabel: {
    fontSize: 14,
    color: '#6b7280',
    width: 60,
  },
  idCardValue: {
    fontSize: 14,
    color: '#1f2937',
    fontWeight: '600',
    flex: 1,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  menuItem: {
    width: '47%',
    margin: '1.5%',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    backgroundColor: '#fff',
  },
  menuIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  menuSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
});

export default TeacherDashboard;