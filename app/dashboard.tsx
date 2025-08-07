import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, StatusBar, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase, ref, get } from 'firebase/database';
import { app } from '../firebase';

const { width } = Dimensions.get('window');

export default function Dashboard() {
  const router = useRouter();
  const [userData, setUserData] = useState(null);
  const [schoolName, setSchoolName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [userType, setUserType] = useState(''); // 'headmaster' or 'teacher'

  const cardGradients = [
    { primary: '#93c5fd', secondary: '#60a5fa' },
    { primary: '#fca5a5', secondary: '#f87171' },
    { primary: '#6ee7b7', secondary: '#34d399' },
    { primary: '#fcd34d', secondary: '#fbbf24' },
    { primary: '#c4b5fd', secondary: '#a78bfa' },
    { primary: '#5eead4', secondary: '#2dd4bf' },
    { primary: '#f9a8d4', secondary: '#f472b6' },
    { primary: '#fde68a', secondary: '#fcd34d' },
    { primary: '#d1d5db', secondary: '#9ca3af' },
    { primary: '#ddd6fe', secondary: '#c4b5fd' },
  ];

  const menuItems = [
    { title: 'schoolprofile', subtitle: 'माझी माहिती', route: '/schoolprofile', icon: '👤' },
    { title: 'Calendar', subtitle: 'कॅलेंडर', route: '/calendar', icon: '📅' },
    { title: 'Add Teacher', subtitle: 'शिक्षक जोडा', route: '/add-teacher', icon: '👩‍🏫' },
    { title: 'General Register', subtitle: 'विद्यार्थी यादी', route: '/general-register', icon: '📘' },
    { title: 'Bonafide', subtitle: 'बोनाफाईड दाखला', route: '/bonafide', icon: '📜' },
    { title: 'सूचना', subtitle: 'Notices', route: '/notice', icon: '📨' },
    { title: 'Security', subtitle: 'सुरक्षा', route: '/security', icon: '🔐' },
    { title: 'Reports', subtitle: 'अहवाल', route: '/reports', icon: '📊' },
    { title: 'Poshan Aahar', subtitle: 'पोषण आहार', route: '/poshan', icon: '🍛' },
  ];

  const quickStats = [
    { label: 'एकूण विद्यार्थी', value: '245', icon: '👥', gradient: cardGradients[0] },
    { label: 'शिक्षक संख्या', value: '12', icon: '👨‍🏫', gradient: cardGradients[1] },
    { label: 'आजची उपस्थिती', value: '89%', icon: '✅', gradient: cardGradients[2] },
    { label: 'वर्ग खोल्या', value: '8', icon: '🏫', gradient: cardGradients[3] },
  ];

  const handleLogout = async () => {
    try {
      // Clear all stored authentication data
      await AsyncStorage.multiRemove([
        'isHeadmasterLoggedIn',
        'loggedHeadmasterUdise',
        'schoolName',
        'principalMobile',
        'loggedTeacherId',
        'teacherData',
        'teacherKey'
      ]);
      router.replace('/');
    } catch (error) {
      console.error('Logout error:', error);
      router.replace('/');
    }
  };

  useEffect(() => {
    checkAuthenticationAndFetchData();
  }, []);

  const checkAuthenticationAndFetchData = async () => {
    try {
      // Check for headmaster login first
      const isHeadmasterLoggedIn = await AsyncStorage.getItem('isHeadmasterLoggedIn');
      const headmasterUdise = await AsyncStorage.getItem('loggedHeadmasterUdise');
      const storedSchoolName = await AsyncStorage.getItem('schoolName');

      // Check for teacher login
      const loggedTeacherId = await AsyncStorage.getItem('loggedTeacherId');
      const storedTeacherData = await AsyncStorage.getItem('teacherData');

      console.log('Dashboard Auth Check:', {
        isHeadmasterLoggedIn,
        headmasterUdise,
        loggedTeacherId,
        storedSchoolName
      });

      if (isHeadmasterLoggedIn === 'true' && headmasterUdise) {
        // Headmaster is logged in
        setUserType('headmaster');
        setSchoolName(storedSchoolName || 'DreamSchool Management');
        setUserData({ 
          name: 'मुख्याध्यापक', 
          udise: headmasterUdise,
          schoolName: storedSchoolName 
        });
      } else if (loggedTeacherId && storedTeacherData) {
        // Teacher is logged in
        setUserType('teacher');
        const parsedTeacherData = JSON.parse(storedTeacherData);
        setUserData(parsedTeacherData);

        if (parsedTeacherData.schoolName) {
          setSchoolName(parsedTeacherData.schoolName);
        } else if (parsedTeacherData.name) {
          setSchoolName(`${parsedTeacherData.name} - शिक्षक`);
        } else {
          setSchoolName('DreamSchool Management');
        }
      } else {
        // No valid login found
        Alert.alert('लॉगिन आवश्यक', 'कृपया पुन्हा लॉगिन करा');
        router.replace('/');
        return;
      }

    } catch (error) {
      console.error('Error checking authentication:', error);
      Alert.alert('त्रुटी', 'डेटा लोड करताना अडचण');
      router.replace('/');
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading screen while checking authentication
  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ fontSize: 18, color: '#60a5fa' }}>लोड होत आहे...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#60a5fa" />
      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        <View style={styles.headerContainer}>
          <View style={styles.headerGradient}>
            <Text style={styles.schoolLabel}>{schoolName}</Text>
            <Text style={styles.welcomeText}>🌟 नमस्कार</Text>
            {userData && (
              <Text style={styles.teacherName}>
                {userType === 'headmaster' ? 
                  `मुख्याध्यापक ${userData.udise ? `(${userData.udise})` : ''}` : 
                  userData.name ? `${userData.name}` : ''
                }
              </Text>
            )}
            <Text style={styles.tagline}>✨ आपल्या स्वप्नांचे शिक्षण ✨</Text>
          </View>

          <View style={styles.statsFloating}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsContainer}>
              {quickStats.map((stat, index) => (
                <View
                  key={index}
                  style={[
                    styles.statCard,
                    {
                      backgroundColor: stat.gradient.primary,
                      shadowColor: stat.gradient.secondary,
                    },
                  ]}
                >
                  <Text style={styles.statIcon}>{stat.icon}</Text>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>🎯 मुख्य मेनू</Text>
          <View style={styles.menuGrid}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuCard,
                  {
                    backgroundColor: cardGradients[index].primary,
                    shadowColor: cardGradients[index].secondary,
                  },
                ]}
                onPress={() => router.push(item.route)}
                activeOpacity={0.85}
              >
                <View style={styles.cardOverlay}>
                  <Text style={styles.menuIcon}>{item.icon}</Text>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <TouchableOpacity
            onPress={handleLogout}
            style={{
              backgroundColor: '#ef4444',
              paddingVertical: 10,
              paddingHorizontal: 20,
              borderRadius: 20,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>🔓 Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>💫 DreamSchool</Text>
          <Text style={styles.footerSubtitle}>Digital Education Management System</Text>
          <Text style={styles.footerCredit}>Made with ❤️ for Maharashtra Schools</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  scrollContainer: { flex: 1 },
  headerContainer: { position: 'relative', marginBottom: 20 },
  headerGradient: {
    backgroundColor: '#60a5fa',
    paddingTop: 40,
    paddingBottom: 80,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: 'center',
  },
  schoolLabel: { fontSize: 26, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  welcomeText: { fontSize: 20, color: '#f0fdf4', marginBottom: 8 },
  teacherName: { fontSize: 18, color: '#e0f2fe', marginBottom: 5 },
  tagline: { fontSize: 16, color: '#e0f2fe' },
  statsFloating: { position: 'absolute', bottom: -50, left: 0, right: 0 },
  statsContainer: { paddingHorizontal: 20 },
  statCard: {
    width: 140,
    height: 100,
    borderRadius: 20,
    marginRight: 15,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  statIcon: { fontSize: 26 },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  statLabel: { fontSize: 12, color: '#fff', opacity: 0.9 },
  menuSection: { paddingHorizontal: 20, marginTop: 70, marginBottom: 30 },
  sectionTitle: { fontSize: 22, fontWeight: 'bold', color: '#1e293b', textAlign: 'center', marginBottom: 20 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  menuCard: {
    width: (width - 60) / 3,
    height: 120,
    borderRadius: 20,
    marginBottom: 15,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  cardOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 },
  menuIcon: { fontSize: 30, marginBottom: 6 },
  menuTitle: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  menuSubtitle: { fontSize: 12, color: '#fff', opacity: 0.9 },
  footer: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    backgroundColor: '#60a5fa',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: 20,
  },
  footerTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  footerSubtitle: { fontSize: 16, color: '#f0f9ff' },
  footerCredit: { fontSize: 14, color: '#e0e7ff' },
});