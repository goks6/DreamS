import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Modal, 
  Alert,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  FlatList
} from 'react-native';

// Import the Firebase Realtime Database reference and functions
import { rtdb } from '../../firebase';
import { ref, get } from "firebase/database";

// Icons (simplified for React Native)
const IconButton = ({ name, size = 24, color = '#666', onPress, style }) => (
  <TouchableOpacity onPress={onPress} style={[styles.iconButton, style]}>
    <Text style={[styles.iconText, { fontSize: size, color }]}>{name}</Text>
  </TouchableOpacity>
);

// Types based on Maharashtra education system
interface Student {
  id: string;
  name: string;
  rollNo: string;
  registerNo: string;
  class: string;
  division: string;
  motherName: string;
  dob: string;
  gender: string;
}

interface SubjectMarks {
  formative: {
    dailyObservation: number;
    oralWork: number;
    practicalExperiment: number;
    projectActivity: number;
    project: number;
    writtenTest: number;
    homework: number;
    other: number;
  };
  summative: {
    oral: number;
    written: number;
  };
}

interface StudentReport {
  studentId: string;
  semester: 'first' | 'second';
  subjects: {
    [key: string]: SubjectMarks;
  };
}

// Maharashtra state curriculum subjects by class
const subjectsByClass: { [key: string]: string[] } = {
  '1': ['मराठी', 'गणित', 'English', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '2': ['मराठी', 'गणित', 'English', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '3': ['मराठी', 'इंग्रजी', 'गणित', 'पर्यावरण अध्ययन', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '4': ['मराठी', 'इंग्रजी', 'गणित', 'पर्यावरण अध्ययन', 'चित्रकला', 'कार्यानुभव', 'क्रीडा/शारीरिक शिक्षण'],
  '5': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'परिसर अभ्यास', 'कला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण'],
  '6': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'परिसर अभ्यास', 'कला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण'],
  '7': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'विज्ञान व तंत्रज्ञान', 'सामाजिक विज्ञान', 'चित्रकला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण'],
  '8': ['मराठी', 'इंग्रजी', 'हिंदी', 'गणित', 'विज्ञान व तंत्रज्ञान', 'सामाजिक विज्ञान', 'चित्रकला', 'कार्यानुभव', 'शारीरिक व आरोग्य शिक्षण']
};

// Marks distribution as per Maharashtra system
const marksDistribution = {
  formative: {
    dailyObservation: { '1-2': 8, '3-4': 7, '5-8': 6 },
    oralWork: { '1-2': 8, '3-4': 7, '5-8': 6 },
    practicalExperiment: { '1-2': 8, '3-4': 7, '5-8': 6 },
    projectActivity: { '1-2': 8, '3-4': 7, '5-8': 6 },
    project: { '1-2': 8, '3-4': 7, '5-8': 6 },
    writtenTest: { '1-2': 12, '3-4': 10, '5-8': 8 },
    homework: { '1-2': 8, '3-4': 7, '5-8': 6 },
    other: { '1-2': 10, '3-4': 8, '5-8': 6 }
  },
  summative: {
    oral: { '1-2': 15, '3-4': 20, '5-8': 25 },
    written: { '1-2': 15, '3-4': 20, '5-8': 25 }
  }
};

const MaharashtraMarksSystem = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [reports, setReports] = useState<StudentReport[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<'first' | 'second'>('first');
  const [currentView, setCurrentView] = useState<'dashboard' | 'marks-entry' | 'report-card' | 'settings'>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showMarksEntry, setShowMarksEntry] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Load sample data or fetch from Firebase on initial render
  useEffect(() => {
    // You can choose to load sample data here if you want a default view
    // Or you can leave this empty and force the user to import
    const sampleStudents: Student[] = [
      {
        id: '1',
        name: 'अर्जुन विशेष जागर',
        rollNo: '1',
        registerNo: '2024001',
        class: '7',
        division: 'अ',
        motherName: 'सुधा जागर',
        dob: '2011-05-15',
        gender: 'पुरुष'
      },
      {
        id: '2',
        name: 'प्रिया शर्मा',
        rollNo: '2',
        registerNo: '2024002',
        class: '7',
        division: 'अ',
        motherName: 'अनिता शर्मा',
        dob: '2011-08-22',
        gender: 'स्त्री'
      },
      {
        id: '3',
        name: 'राहुल पाटील',
        rollNo: '3',
        registerNo: '2024003',
        class: '8',
        division: 'आ',
        motherName: 'मंजुषा पाटील',
        dob: '2010-12-10',
        gender: 'पुरुष'
      }
    ];
    setStudents(sampleStudents);
  }, []);

  const getMarksForClass = (classNum: string, category: keyof typeof marksDistribution.formative | 'oral' | 'written') => {
    const num = parseInt(classNum);
    let range = '1-2';
    if (num >= 3 && num <= 4) range = '3-4';
    else if (num >= 5) range = '5-8';
    
    if (category === 'oral' || category === 'written') {
      return marksDistribution.summative[category][range as keyof typeof marksDistribution.summative.oral];
    }
    return marksDistribution.formative[category][range as keyof typeof marksDistribution.formative.dailyObservation];
  };

  const getGradeStage = (classNum: string): string => {
    const num = parseInt(classNum);
    if (num <= 2) return 'प्राथमिक स्तर';
    if (num <= 4) return 'तयारी स्तर';
    if (num <= 8) return 'मध्यम स्तर';
    return '';
  };

  // ⭐️ UPDATED: This function now correctly fetches data from Firebase
  const importFromFirebase = async () => {
    setIsImporting(true);
    try {
      // Create a reference to the 'general-register' path in your Realtime Database
      const studentsRef = ref(rtdb, 'general-register');
      const snapshot = await get(studentsRef);
      
      if (snapshot.exists()) {
        const firebaseStudents = snapshot.val();
        
        // Convert the Firebase object into the Student array format
        const newStudents = Object.values(firebaseStudents).map((studentData: any) => ({
          id: studentData.registerNo, // Using registerNo as a unique ID
          name: studentData.fullName,
          rollNo: '', // Assuming rollNo might not be in your Firebase data, you'll need to define how to handle this
          registerNo: studentData.registerNo,
          class: studentData.currentClass,
          division: studentData.division,
          motherName: studentData.motherName,
          dob: studentData.dob,
          gender: studentData.gender,
        }));
        setStudents(newStudents);
        Alert.alert('यशस्वी', 'Firebase मधून विद्यार्थी डेटा आयात झाला!');
      } else {
        Alert.alert('माहिती नाही', 'Firebase मध्ये कोणताही विद्यार्थी डेटा सापडला नाही.');
      }
    } catch (error) {
      console.error("Failed to import students:", error);
      Alert.alert('त्रुटी', 'डेटा आयात करताना त्रुटी आली.');
    } finally {
      setIsImporting(false);
    }
  };

  const generateReportCard = (student: Student) => {
    const reportData = reports.find(r => r.studentId === student.id && r.semester === selectedSemester);
    if (!reportData) {
      Alert.alert('माहिती नाही', 'या विद्यार्थ्यासाठी गुण नोंदवलेले नाहीत');
      return;
    }
    Alert.alert('रिपोर्ट तयार', `${student.name} चा अहवाल तयार करत आहे...`);
  };

  const filteredStudents = students.filter(student => 
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.rollNo.includes(searchTerm) ||
    (selectedClass && student.class === selectedClass)
  );

  const renderDashboard = () => (
    <ScrollView style={styles.container}>
      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>👥</Text>
          <Text style={styles.statLabel}>एकूण विद्यार्थी</Text>
          <Text style={styles.statValue}>{students.length}</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📊</Text>
          <Text style={styles.statLabel}>गुण नोंदवलेले</Text>
          <Text style={styles.statValue}>{reports.length}</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📄</Text>
          <Text style={styles.statLabel}>अहवाल तयार</Text>
          <Text style={styles.statValue}>{reports.filter(r => r.semester === selectedSemester).length}</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📈</Text>
          <Text style={styles.statLabel}>सरासरी गुण</Text>
          <Text style={styles.statValue}>78%</Text>
        </View>
      </View>

      {/* Recent Activity */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>अलीकडील क्रियाकलाप</Text>
        <View style={styles.activityCard}>
          <View style={styles.activityItem}>
            <View style={[styles.activityDot, { backgroundColor: '#10B981' }]} />
            <Text style={styles.activityText}>अर्जुन विशेष जागर च्या गुण नोंदवले</Text>
            <Text style={styles.activityTime}>2 तास पूर्वी</Text>
          </View>
          <View style={styles.activityItem}>
            <View style={[styles.activityDot, { backgroundColor: '#3B82F6' }]} />
            <Text style={styles.activityText}>इयत्ता 7 अ च्या अहवाल तयार केले</Text>
            <Text style={styles.activityTime}>5 तास पूर्वी</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderMarksEntry = () => (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>गुण नोंदणी - {selectedSemester === 'first' ? 'प्रथम सत्र' : 'द्वितीय सत्र'}</Text>
        
        <FlatList
          data={filteredStudents}
          keyExtractor={(item) => item.id}
          renderItem={({ item: student }) => (
            <View style={styles.studentCard}>
              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.studentDetails}>
                  रोल: {student.rollNo} | इयत्ता: {student.class}{student.division} | {getGradeStage(student.class)}
                </Text>
              </View>
              <View style={styles.studentActions}>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedStudent(student);
                    setShowMarksEntry(true);
                  }}
                  style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
                >
                  <Text style={styles.actionButtonText}>गुण भरा</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => generateReportCard(student)}
                  style={[styles.actionButton, { backgroundColor: '#10B981' }]}
                >
                  <Text style={styles.actionButtonText}>प्रिंट</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          scrollEnabled={false}
        />
      </View>
    </ScrollView>
  );

  const renderReportCard = () => (
    <View style={styles.container}>
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateIcon}>📄</Text>
        <Text style={styles.emptyStateTitle}>अहवाल निवडा</Text>
        <Text style={styles.emptyStateText}>विद्यार्थी निवडून त्यांचा अहवाल पहा</Text>
      </View>
    </View>
  );

  const renderSettings = () => (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>गुण वाटप</Text>
        <View style={styles.settingsCard}>
          <Text style={styles.settingsText}>• इयत्ता 1-2: आकारिक 70 गुण, संकलित 30 गुण</Text>
          <Text style={styles.settingsText}>• इयत्ता 3-4: आकारिक 60 गुण, संकलित 40 गुण</Text>
          <Text style={styles.settingsText}>• इयत्ता 5-8: आकारिक 50 गुण, संकलित 50 गुण</Text>
        </View>
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>डेटा व्यवस्थापन</Text>
        <TouchableOpacity style={[styles.settingsButton, { backgroundColor: '#3B82F6' }]}>
          <Text style={styles.settingsButtonText}>डेटा निर्यात करा</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.settingsButton, { backgroundColor: '#EF4444' }]}>
          <Text style={styles.settingsButtonText}>सर्व डेटा रीसेट करा</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderMarksEntryModal = () => {
    if (!selectedStudent) return null;

    const subjects = subjectsByClass[selectedStudent.class] || [];

    return (
      <Modal
        visible={showMarksEntry}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedStudent.name} - गुण नोंदणी</Text>
            <TouchableOpacity
              onPress={() => setShowMarksEntry(false)}
              style={styles.closeButton}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.studentInfoCard}>
            <Text style={styles.studentInfoText}>
              इयत्ता: {selectedStudent.class}{selectedStudent.division} | 
              रोल: {selectedStudent.rollNo} | 
              {getGradeStage(selectedStudent.class)}
            </Text>
          </View>

          <ScrollView style={styles.marksScrollView}>
            {subjects.map((subject, index) => (
              <View key={subject} style={styles.subjectCard}>
                <View style={styles.subjectHeader}>
                  <View style={styles.subjectNumber}>
                    <Text style={styles.subjectNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.subjectName}>{subject}</Text>
                </View>
                
                {/* Formative Assessment */}
                <View style={styles.assessmentSection}>
                  <Text style={styles.assessmentTitle}>आकारिक मूल्यमापन</Text>
                  <View style={styles.marksGrid}>
                    {[
                      { key: 'dailyObservation', label: 'दैनंदिन निरीक्षण' },
                      { key: 'oralWork', label: 'तोंडी काम' },
                      { key: 'practicalExperiment', label: 'प्रात्यक्षिक/प्रयोग' },
                      { key: 'projectActivity', label: 'उपक्रम/कृती' },
                      { key: 'project', label: 'प्रकल्प' },
                      { key: 'writtenTest', label: 'चाचणी (लेखी)' },
                      { key: 'homework', label: 'स्वाध्याय व कार्य' },
                      { key: 'other', label: 'इतर' }
                    ].map(item => {
                      const maxMarks = getMarksForClass(selectedStudent.class, item.key as any);
                      return (
                        <View key={item.key} style={styles.marksRow}>
                          <Text style={styles.marksLabel}>{item.label}</Text>
                          <View style={styles.marksInputContainer}>
                            <TextInput
                              style={styles.marksInput}
                              placeholder="0"
                              keyboardType="numeric"
                              maxLength={2}
                            />
                            <Text style={styles.maxMarks}>/{maxMarks}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Summative Assessment */}
                <View style={styles.assessmentSection}>
                  <Text style={[styles.assessmentTitle, { backgroundColor: '#FEF3C7' }]}>संकलित मूल्यमापन</Text>
                  <View style={styles.marksGrid}>
                    {[
                      { key: 'oral', label: 'तोंडी परीक्षा' },
                      { key: 'written', label: 'लेखी परीक्षा' }
                    ].map(item => {
                      const maxMarks = getMarksForClass(selectedStudent.class, item.key as any);
                      return (
                        <View key={item.key} style={styles.marksRow}>
                          <Text style={styles.marksLabel}>{item.label}</Text>
                          <View style={styles.marksInputContainer}>
                            <TextInput
                              style={styles.marksInput}
                              placeholder="0"
                              keyboardType="numeric"
                              maxLength={2}
                            />
                            <Text style={styles.maxMarks}>/{maxMarks}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Subject Total */}
                <View style={styles.subjectTotal}>
                  <Text style={styles.subjectTotalLabel}>विषय एकूण:</Text>
                  <Text style={styles.subjectTotalValue}>0 / 100</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: '#10B981' }]}
              onPress={() => {
                Alert.alert('यशस्वी', 'गुण सेव्ह झाले!');
                setShowMarksEntry(false);
              }}
            >
              <Text style={styles.modalButtonText}>गुण सेव्ह करा</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: '#6B7280' }]}
              onPress={() => setShowMarksEntry(false)}
            >
              <Text style={styles.modalButtonText}>रद्द करा</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    );
  };

  const renderAddStudentModal = () => (
    <Modal
      visible={showAddStudent}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>नवीन विद्यार्थी जोडा</Text>
          <TouchableOpacity
            onPress={() => setShowAddStudent(false)}
            style={styles.closeButton}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.formScrollView}>
          <View style={styles.formField}>
            <Text style={styles.formLabel}>विद्यार्थी नाव</Text>
            <TextInput
              style={styles.formInput}
              placeholder="पूर्ण नाव लिहा"
            />
          </View>

          <View style={styles.formRow}>
            <View style={styles.formFieldHalf}>
              <Text style={styles.formLabel}>रोल नंबर</Text>
              <TextInput
                style={styles.formInput}
                placeholder="1"
                keyboardType="numeric"
              />
            </View>
            <View style={styles.formFieldHalf}>
              <Text style={styles.formLabel}>रजिस्टर नंबर</Text>
              <TextInput
                style={styles.formInput}
                placeholder="2024001"
              />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={styles.formFieldHalf}>
              <Text style={styles.formLabel}>इयत्ता</Text>
              <TextInput
                style={styles.formInput}
                placeholder="निवडा"
              />
            </View>
            <View style={styles.formFieldHalf}>
              <Text style={styles.formLabel}>तुकडी</Text>
              <TextInput
                style={styles.formInput}
                placeholder="निवडा"
              />
            </View>
          </View>

          <View style={styles.formField}>
            <Text style={styles.formLabel}>आईचे नाव</Text>
            <TextInput
              style={styles.formInput}
              placeholder="आईचे पूर्ण नाव"
            />
          </View>

          <View style={styles.formRow}>
            <View style={styles.formFieldHalf}>
              <Text style={styles.formLabel}>जन्म दिनांक</Text>
              <TextInput
                style={styles.formInput}
                placeholder="DD/MM/YYYY"
              />
            </View>
            <View style={styles.formFieldHalf}>
              <Text style={styles.formLabel}>लिंग</Text>
              <TextInput
                style={styles.formInput}
                placeholder="निवडा"
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.modalFooter}>
          <TouchableOpacity
            style={[styles.modalButton, { backgroundColor: '#10B981' }]}
            onPress={() => {
              Alert.alert('यशस्वी', 'विद्यार्थी जोडला!');
              setShowAddStudent(false);
            }}
          >
            <Text style={styles.modalButtonText}>विद्यार्थी जोडा</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalButton, { backgroundColor: '#6B7280' }]}
            onPress={() => setShowAddStudent(false)}
          >
            <Text style={styles.modalButtonText}>रद्द करा</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>📚</Text>
          <Text style={styles.headerTitle}>महाराष्ट्र शिक्षण मूल्यमापन प्रणाली</Text>
        </View>
        
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.semesterButton}
            onPress={() => setSelectedSemester(selectedSemester === 'first' ? 'second' : 'first')}
          >
            <Text style={styles.semesterButtonText}>
              {selectedSemester === 'first' ? 'प्रथम सत्र' : 'द्वितीय सत्र'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={importFromFirebase}
            disabled={isImporting}
            style={[styles.importButton, isImporting && styles.importButtonDisabled]}
          >
            <Text style={styles.importButtonText}>
              {isImporting ? 'आयात होत आहे...' : 'Firebase आयात'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Navigation */}
      <View style={styles.navigation}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'dashboard', label: 'डॅशबोर्ड', icon: '📊' },
            { key: 'marks-entry', label: 'गुण नोंदणी', icon: '🧮' },
            { key: 'report-card', label: 'अहवाल पत्रिका', icon: '📄' },
            { key: 'settings', label: 'सेटिंग्ज', icon: '⚙️' }
          ].map(item => (
            <TouchableOpacity
              key={item.key}
              onPress={() => setCurrentView(item.key as any)}
              style={[
                styles.navItem,
                currentView === item.key && styles.navItemActive
              ]}
            >
              <Text style={styles.navIcon}>{item.icon}</Text>
              <Text style={[
                styles.navLabel,
                currentView === item.key && styles.navLabelActive
              ]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Search and Filter */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="विद्यार्थी शोधा..."
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
        </View>
        
        <TouchableOpacity style={styles.filterButton}>
          <Text style={styles.filterButtonText}>इयत्ता</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => setShowAddStudent(true)}
          style={styles.addButton}
        >
          <Text style={styles.addButtonText}>+ नवीन</Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      {currentView === 'dashboard' && renderDashboard()}
      {currentView === 'marks-entry' && renderMarksEntry()}
      {currentView === 'report-card' && renderReportCard()}
      {currentView === 'settings' && renderSettings()}

      {/* Modals */}
      {renderMarksEntryModal()}
      {renderAddStudentModal()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  semesterButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
  },
  semesterButtonText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  importButton: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  importButtonDisabled: {
    opacity: 0.5,
  },
  importButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  navigation: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingVertical: 8,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  navItemActive: {
    borderBottomColor: '#EA580C',
  },
  navIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  navLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  navLabelActive: {
    color: '#EA580C',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 14,
    color: '#111827',
  },
  filterButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  filterButtonText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  addButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    width: '48%',
    marginRight: '2%',
    marginBottom: 12,
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  section: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
  },
  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  activityText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  activityTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  studentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  studentInfo: {
    marginBottom: 12,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  studentDetails: {
    fontSize: 14,
    color: '#6B7280',
  },
  studentActions: {
    flexDirection: 'row',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  settingsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  settingsText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
  },
  settingsButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  settingsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#6B7280',
  },
  studentInfoCard: {
    backgroundColor: '#FEF3C7',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  studentInfoText: {
    fontSize: 14,
    color: '#92400E',
  },
  marksScrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  subjectCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  subjectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  subjectNumber: {
    backgroundColor: '#FED7AA',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  subjectNumberText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#EA580C',
  },
  subjectName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  assessmentSection: {
    marginBottom: 16,
  },
  assessmentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 8,
  },
  marksGrid: {
    paddingLeft: 8,
  },
  marksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  marksLabel: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
  },
  marksInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  marksInput: {
    width: 40,
    height: 32,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 4,
    textAlign: 'center',
    fontSize: 12,
    backgroundColor: '#FFFFFF',
  },
  maxMarks: {
    fontSize: 12,
    color: '#9CA3AF',
    marginLeft: 4,
  },
  subjectTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  subjectTotalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  subjectTotalValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#10B981',
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  formScrollView: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  formField: {
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  formFieldHalf: {
    flex: 1,
    marginRight: 8,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
  },
  iconButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  iconText: {
    fontWeight: 'bold',
  },
});

export default MaharashtraMarksSystem;