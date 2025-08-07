// app/bonafide.tsx - Expo Router page
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase, ref, get, push } from 'firebase/database';
import { app } from '../firebase'; // Adjust path as needed
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

export default function Bonafide() {
  const [schoolData, setSchoolData] = useState<any>({});
  const [searchText, setSearchText] = useState('');
  const [studentData, setStudentData] = useState<any>(null);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    await Promise.all([loadSchoolProfile(), loadAllStudents()]);
    setLoading(false);
  };

  const loadSchoolProfile = async () => {
    try {
      const mobile = await AsyncStorage.getItem('mobile');
      if (!mobile) {
        Alert.alert('Error', 'मोबाईल नंबर सापडला नाही');
        return;
      }
      
      const db = getDatabase(app);
      
      // First try to get teacher data to find UDISE
      const teacherSnapshot = await get(ref(db, `teachers/${mobile}`));
      if (teacherSnapshot.exists()) {
        const teacherData = teacherSnapshot.val();
        console.log('Teacher data:', teacherData);
        
        // Extract UDISE from teacherID or use a different approach
        const teacherId = teacherData.teacherId;
        if (teacherId && teacherId.length > 10) {
          const udiseNo = teacherId.substring(0, 11); // First 11 digits as UDISE
          
          // Now get school data using UDISE
          const schoolSnapshot = await get(ref(db, `schools/${udiseNo}`));
          if (schoolSnapshot.exists()) {
            const schoolInfo = schoolSnapshot.val();
            setSchoolData({
              schoolName: schoolInfo.schoolName,
              udiseNo: schoolInfo.udiseNo,
              principalMobile: schoolInfo.principalMobile,
              address: 'जिल्हा - नागपूर, महाराष्ट्र' // Default address, can be made dynamic
            });
            console.log('School data loaded:', schoolInfo);
            return;
          }
        }
      }
      
      // Fallback: Search all schools for matching principal mobile
      const allSchoolsSnapshot = await get(ref(db, 'schools'));
      if (allSchoolsSnapshot.exists()) {
        const schools = allSchoolsSnapshot.val();
        const schoolEntry = Object.entries(schools).find(([udise, data]: any) => 
          data.principalMobile === mobile
        );
        
        if (schoolEntry) {
          const [udise, schoolInfo]: any = schoolEntry;
          setSchoolData({
            schoolName: schoolInfo.schoolName,
            udiseNo: schoolInfo.udiseNo,
            principalMobile: schoolInfo.principalMobile,
            address: 'जिल्हा - नागपूर, महाराष्ट्र'
          });
          console.log('School data found via search:', schoolInfo);
        } else {
          setSchoolData({
            schoolName: 'शाळेचे नाव उपलब्ध नाही',
            address: 'पत्ता उपलब्ध नाही',
            udiseNo: '',
            principalMobile: mobile
          });
        }
      }
    } catch (error) {
      console.error('School profile load error:', error);
      setSchoolData({
        schoolName: 'शाळेचे नाव लोड करता आले नाही',
        address: 'पत्ता लोड करता आला नाही',
        udiseNo: '',
        principalMobile: ''
      });
    }
  };

  const loadAllStudents = async () => {
    try {
      const db = getDatabase(app);
      const snapshot = await get(ref(db, 'general-register'));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const students = Object.entries(data).map(([id, details]: any) => ({ 
          id, 
          ...details 
        }));
        setAllStudents(students);
        console.log('Total students loaded:', students.length);
      } else {
        setAllStudents([]);
        console.log('No students found');
      }
    } catch (error) {
      console.error('Students load error:', error);
      setAllStudents([]);
    }
  };

  const searchStudent = async () => {
    if (!searchText.trim()) {
      Alert.alert('Error', 'कृपया शोध टेक्स्ट टाका');
      return;
    }

    setSearching(true);
    console.log('Searching for:', searchText);

    // Search by multiple criteria
    const found = allStudents.find(student => {
      const searchLower = searchText.toLowerCase().trim();
      
      return (
        student.fullName?.toLowerCase().includes(searchLower) ||
        student.registerNo === searchText.trim() ||
        student.studentId === searchText.trim() ||
        student.currentClass === searchText.trim() ||
        student.fatherName?.toLowerCase().includes(searchLower) ||
        student.motherName?.toLowerCase().includes(searchLower)
      );
    });

    if (found) {
      setStudentData(found);
      console.log('Student found:', found);
      
      // Save search history
      try {
        const mobile = await AsyncStorage.getItem('mobile');
        if (mobile) {
          const db = getDatabase(app);
          const historyRef = ref(db, `bonafide-history/${mobile}`);
          const timestamp = new Date().toLocaleString('en-GB');
          const newEntry = {
            studentName: found.fullName,
            registerNo: found.registerNo,
            currentClass: found.currentClass,
            timestamp
          };
          await push(historyRef, newEntry);
        }
      } catch (error) {
        console.error('History save error:', error);
      }
    } else {
      Alert.alert('माहिती', 'विद्यार्थी सापडला नाही\n\nकृपया हे वापरून शोधा:\n• पूर्ण नाव\n• जनरल रजिस्टर क्र.\n• विद्यार्थी ID\n• इयत्ता');
      setStudentData(null);
    }
    setSearching(false);
  };

  const generatePDF = async () => {
    if (!studentData) {
      Alert.alert('Error', 'पहिले विद्यार्थी शोधा');
      return;
    }

    try {
      const today = new Date().toLocaleDateString('hi-IN');

      let base64Image = '';
      if (studentData.photoUri && studentData.photoUri.startsWith('file://')) {
        try {
          const base64 = await FileSystem.readAsStringAsync(studentData.photoUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          base64Image = `<img src="data:image/jpeg;base64,${base64}" style="width:80px;height:100px;position:absolute;top:40px;right:40px;border:1px solid #000;" />`;
        } catch (error) {
          console.log('Photo conversion failed:', error);
        }
      }

      const htmlContent = `
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; padding: 40px; position: relative; }
              .header { text-align: center; margin-bottom: 30px; }
              .school-name { font-size: 24px; font-weight: bold; margin: 0; }
              .address { font-size: 16px; margin: 5px 0; }
              .udise { font-size: 14px; color: #666; }
              .title { font-size: 20px; font-weight: bold; text-decoration: underline; margin: 20px 0; }
              .content { font-size: 16px; line-height: 1.8; margin-top: 30px; }
              .bold { font-weight: bold; }
              .footer { margin-top: 50px; display: flex; justify-content: space-between; }
              .signature { text-align: right; }
            </style>
          </head>
          <body>
            ${base64Image}
            <div class="header">
              <div class="school-name">${schoolData.schoolName || 'शाळेचे नाव'}</div>
              <div class="address">${schoolData.address || 'शाळेचा पत्ता'}</div>
              <div class="udise">UDISE: ${schoolData.udiseNo || 'N/A'}</div>
              <div class="title">बोनाफाईड प्रमाणपत्र</div>
            </div>

            <div class="content">
              <p>प्रमाणित करण्यात येते की,</p>
              
              <p>श्री/सौ./कुमार/कुमारी <span class="bold">${studentData.fullName}</span></p>
              
              <p>वडील: <span class="bold">${studentData.fatherName || 'N/A'}</span></p>
              <p>आई: <span class="bold">${studentData.motherName || 'N/A'}</span></p>
              
              <p>हा/ही/हे या शाळेचे/ची विद्यार्थी/विद्यार्थिनी असून जनरल रजिस्टर क्रमांक <span class="bold">${studentData.registerNo}</span> नुसार नोंदवलेली जन्म तारीख <span class="bold">${studentData.dob || 'N/A'}</span> आहे.</p>
              
              ${studentData.dobWords ? `<p>अक्षरी: <span class="bold">${studentData.dobWords}</span></p>` : ''}
              
              <p>त्याची/तिची जात <span class="bold">${studentData.religion || 'N/A'} - ${studentData.caste || 'N/A'}</span> ही आहे.</p>
              
              <p>जात संवर्ग: <span class="bold">${studentData.category || 'N/A'}</span></p>
              
              <p>तो/ती <span class="bold">इयत्ता ${studentData.currentClass}</span> <span class="bold">${studentData.division}</span> तुकडीत शिकत आहे/होता/होती.</p>
              
              <p>आधार क्रमांक: <span class="bold">${studentData.aadharNo || 'N/A'}</span></p>
              <p>विद्यार्थी ओळखपत्र क्र.: <span class="bold">${studentData.studentId || 'N/A'}</span></p>
              
              <p><span class="bold">सबब दाखला देण्यात येत आहे.</span></p>

              <div class="footer">
                <div>
                  <p>दिनांक: ${today}</p>
                  <p>स्थळ: नागपूर</p>
                </div>
                <div class="signature">
                  <p>मुख्याध्यापक</p>
                  <p>${schoolData.schoolName || 'शाळेचे नाव'}</p>
                </div>
              </div>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'बोनाफाईड प्रमाणपत्र शेअर करा'
        });
      } else {
        Alert.alert('Success', 'PDF तयार झाली: ' + uri);
      }
    } catch (error) {
      console.error('PDF generation error:', error);
      Alert.alert('Error', 'PDF तयार करताना समस्या आली');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>माहिती लोड करत आहे...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header with School Info */}
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.header}>
          <Icon name="school" size={40} color="#fff" />
          <Text style={styles.schoolName}>{schoolData.schoolName}</Text>
          <Text style={styles.schoolAddress}>{schoolData.address}</Text>
          {schoolData.udiseNo && (
            <Text style={styles.udiseText}>UDISE: {schoolData.udiseNo}</Text>
          )}
        </LinearGradient>

        {/* Main Title */}
        <View style={styles.titleContainer}>
          <Icon name="verified-user" size={30} color="#DC2626" />
          <Text style={styles.heading}>बोनाफाईड प्रमाणपत्र</Text>
        </View>

        {/* Search Section */}
        <View style={styles.searchSection}>
          <View style={styles.inputContainer}>
            <Icon name="search" size={24} color="#667eea" style={styles.searchIcon} />
            <TextInput
              style={styles.input}
              placeholder="नाव / जनरल रजिस्टर क्र. / विद्यार्थी ID / इयत्ता"
              value={searchText}
              onChangeText={setSearchText}
              placeholderTextColor="#999"
            />
          </View>

          <TouchableOpacity 
            style={styles.searchButton} 
            onPress={searchStudent}
            disabled={searching}
          >
            <LinearGradient colors={['#2563EB', '#1d4ed8']} style={styles.searchButtonGradient}>
              {searching ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Icon name="search" size={20} color="#fff" />
              )}
              <Text style={styles.searchButtonText}>
                {searching ? 'शोधत आहे...' : 'विद्यार्थी शोधा'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.infoRow}>
            <Icon name="people" size={16} color="#666" />
            <Text style={styles.infoText}>एकूण विद्यार्थी: {allStudents.length}</Text>
          </View>
        </View>

        {/* Student Certificate Display */}
        {studentData && (
          <View style={styles.certificateContainer}>
            <LinearGradient colors={['#f8fafc', '#e2e8f0']} style={styles.certificateBox}>
              {studentData.photoUri && (
                <Image source={{ uri: studentData.photoUri }} style={styles.photo} />
              )}
              
              <View style={styles.certificateHeader}>
                <Icon name="verified" size={24} color="#16a34a" />
                <Text style={styles.certificateTitle}>प्रमाणपत्र</Text>
              </View>
              
              <Text style={styles.cText}>प्रमाणित करण्यात येते की,</Text>
              
              <View style={styles.studentInfoGrid}>
                <View style={styles.infoItem}>
                  <Text style={styles.label}>नाव:</Text>
                  <Text style={styles.value}>{studentData.fullName}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>वडील:</Text>
                  <Text style={styles.value}>{studentData.fatherName || 'N/A'}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>आई:</Text>
                  <Text style={styles.value}>{studentData.motherName || 'N/A'}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>रजिस्टर क्र.:</Text>
                  <Text style={styles.value}>{studentData.registerNo}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>विद्यार्थी ID:</Text>
                  <Text style={styles.value}>{studentData.studentId}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>जन्मतारीख:</Text>
                  <Text style={styles.value}>{studentData.dob}</Text>
                </View>
                
                {studentData.dobWords && (
                  <View style={styles.infoItem}>
                    <Text style={styles.label}>अक्षरी:</Text>
                    <Text style={styles.value}>{studentData.dobWords}</Text>
                  </View>
                )}
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>धर्म-जात:</Text>
                  <Text style={styles.value}>{studentData.religion} - {studentData.caste}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>संवर्ग:</Text>
                  <Text style={styles.value}>{studentData.category}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>इयत्ता:</Text>
                  <Text style={styles.value}>{studentData.currentClass} - {studentData.division}</Text>
                </View>
                
                <View style={styles.infoItem}>
                  <Text style={styles.label}>आधार:</Text>
                  <Text style={styles.value}>{studentData.aadharNo}</Text>
                </View>
              </View>
              
              <View style={styles.conclusionContainer}>
                <Icon name="assignment-turned-in" size={20} color="#DC2626" />
                <Text style={styles.conclusionText}>सबब दाखला देण्यात येत आहे.</Text>
              </View>
            </LinearGradient>
          </View>
        )}

        {/* PDF Generate Button */}
        {studentData && (
          <TouchableOpacity style={styles.pdfButton} onPress={generatePDF}>
            <LinearGradient colors={['#16a34a', '#15803d']} style={styles.pdfButtonGradient}>
              <Icon name="picture-as-pdf" size={24} color="#fff" />
              <Text style={styles.pdfButtonText}>PDF तयार करा आणि शेअर करा</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f1f5f9',
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  schoolName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  schoolAddress: {
    fontSize: 14,
    color: '#e2e8f0',
    textAlign: 'center',
    marginBottom: 4,
  },
  udiseText: {
    fontSize: 12,
    color: '#cbd5e1',
    textAlign: 'center',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#DC2626',
    marginLeft: 12,
    textDecorationLine: 'underline',
  },
  searchSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    padding: 16,
    fontSize: 16,
    color: '#1e293b',
  },
  searchButton: {
    borderRadius: 12,
    elevation: 3,
    marginBottom: 12,
  },
  searchButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  certificateContainer: {
    marginBottom: 20,
  },
  certificateBox: {
    borderRadius: 16,
    padding: 20,
    position: 'relative',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.27,
    shadowRadius: 4.65,
  },
  certificateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  certificateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#16a34a',
    marginLeft: 8,
  },
  photo: {
    width: 80,
    height: 100,
    position: 'absolute',
    top: 16,
    right: 16,
    borderColor: '#334155',
    borderWidth: 2,
    borderRadius: 8,
  },
  cText: {
    fontSize: 16,
    marginBottom: 16,
    color: '#1e293b',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  studentInfoGrid: {
    marginBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#475569',
    width: '30%',
  },
  value: {
    fontSize: 14,
    color: '#1e293b',
    flex: 1,
    fontWeight: '500',
  },
  conclusionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  conclusionText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#DC2626',
    marginLeft: 8,
  },
  pdfButton: {
    borderRadius: 12,
    elevation: 5,
    marginBottom: 20,
  },
  pdfButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
  },
  pdfButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
});