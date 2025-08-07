import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase, ref, get } from 'firebase/database';
import { app } from '../../firebase'; // Adjust path as needed

const db = getDatabase(app);

// Types
interface Student {
  id: string;
  name: string;
  rollNumber: string;
  class: string;
  registerNo: string;
  motherName: string;
  dob: string;
  gender: string;
  division: string;
}

interface FormativeMarks {
  dailyObservation: number;
  oralWork: number;
  practicalExperiment: number;
  projectActivity: number;
  project: number;
  writtenTest: number;
  homework: number;
  other: number;
}

interface SummativeMarks {
  oral: number;
  written: number;
}

interface SubjectMarks {
  formative: FormativeMarks;
  summative: SummativeMarks;
}

interface StudentMarks {
  studentId: string;
  semester: 'first' | 'second';
  subjects: {
    marathi: SubjectMarks;
    mathematics: SubjectMarks;
    english: SubjectMarks;
    environmentalStudies: SubjectMarks;
    socialScience: SubjectMarks;
  };
}

// Weight Configuration for different classes
interface WeightConfig {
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

// Class-wise weight configurations
interface ClassWeightConfigs {
  [key: string]: WeightConfig;
}

const MarksApp: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [marksData, setMarksData] = useState<StudentMarks[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<'first' | 'second'>('first');
  const [selectedSubject, setSelectedSubject] = useState<keyof StudentMarks['subjects']>('marathi');
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showMarksEntry, setShowMarksEntry] = useState(false);
  const [showWeightConfig, setShowWeightConfig] = useState(false);
  const [selectedClass, setSelectedClass] = useState<string>('1'); // For weight configuration
  const [isImporting, setIsImporting] = useState(false);
  
  // Form states
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentRoll, setNewStudentRoll] = useState('');
  const [newStudentClass, setNewStudentClass] = useState('');
  
  // Marks entry states
  const [currentMarks, setCurrentMarks] = useState<SubjectMarks>({
    formative: {
      dailyObservation: 0,
      oralWork: 0,
      practicalExperiment: 0,
      projectActivity: 0,
      project: 0,
      writtenTest: 0,
      homework: 0,
      other: 0,
    },
    summative: {
      oral: 0,
      written: 0,
    },
  });

  // Default class-wise weight configurations
  const getDefaultWeightConfigs = (): ClassWeightConfigs => ({
    '1': {
      formative: {
        dailyObservation: 8,
        oralWork: 8,
        practicalExperiment: 8,
        projectActivity: 8,
        project: 8,
        writtenTest: 12,
        homework: 8,
        other: 10,
      },
      summative: {
        oral: 15,
        written: 15,
      },
    },
    '2': {
      formative: {
        dailyObservation: 8,
        oralWork: 8,
        practicalExperiment: 8,
        projectActivity: 8,
        project: 8,
        writtenTest: 12,
        homework: 8,
        other: 10,
      },
      summative: {
        oral: 15,
        written: 15,
      },
    },
    '3': {
      formative: {
        dailyObservation: 7,
        oralWork: 7,
        practicalExperiment: 7,
        projectActivity: 7,
        project: 7,
        writtenTest: 10,
        homework: 7,
        other: 8,
      },
      summative: {
        oral: 20,
        written: 20,
      },
    },
    '4': {
      formative: {
        dailyObservation: 7,
        oralWork: 7,
        practicalExperiment: 7,
        projectActivity: 7,
        project: 7,
        writtenTest: 10,
        homework: 7,
        other: 8,
      },
      summative: {
        oral: 20,
        written: 20,
      },
    },
    '5': {
      formative: {
        dailyObservation: 6,
        oralWork: 6,
        practicalExperiment: 6,
        projectActivity: 6,
        project: 6,
        writtenTest: 8,
        homework: 6,
        other: 6,
      },
      summative: {
        oral: 25,
        written: 25,
      },
    },
    '6': {
      formative: {
        dailyObservation: 6,
        oralWork: 6,
        practicalExperiment: 6,
        projectActivity: 6,
        project: 6,
        writtenTest: 8,
        homework: 6,
        other: 6,
      },
      summative: {
        oral: 25,
        written: 25,
      },
    },
  });

  const [classWeightConfigs, setClassWeightConfigs] = useState<ClassWeightConfigs>(getDefaultWeightConfigs());

  // Subject names in Marathi
  const subjectNames = {
    marathi: 'मराठी',
    mathematics: 'गणित',
    english: 'इंग्रजी',
    environmentalStudies: 'परिसर अभ्यास',
    socialScience: 'सामाजिक शास्त्रे',
  };

  // Formative assessment categories in Marathi
  const formativeCategories = {
    dailyObservation: 'दैनंदिन निरीक्षण',
    oralWork: 'तोंडी काम',
    practicalExperiment: 'प्रात्यक्षिक / प्रयोग',
    projectActivity: 'उपक्रम / कृती',
    project: 'प्रकल्प',
    writtenTest: 'चाचणी (लेखी)',
    homework: 'स्वाध्याय व वर्ग कार्य',
    other: 'इतर',
  };

  // Class options
  const classOptions = [
    { label: 'इ.१ली', value: '1' },
    { label: 'इ.२री', value: '2' },
    { label: 'इ.३री', value: '3' },
    { label: 'इ.४थी', value: '4' },
    { label: 'इ.५वी', value: '5' },
    { label: 'इ.६वी', value: '6' },
  ];

  // Get class number from student class string (e.g., "5-अ" -> "5")
  const getClassNumber = (studentClass: string): string => {
    const match = studentClass.match(/(\d+)/);
    return match ? match[1] : '1';
  };

  // Get weight config for specific class
  const getWeightConfigForClass = (studentClass: string): WeightConfig => {
    const classNumber = getClassNumber(studentClass);
    return classWeightConfigs[classNumber] || classWeightConfigs['1'];
  };

  // Get class distribution info
  const getClassDistribution = (classNumber: string) => {
    const config = classWeightConfigs[classNumber];
    const formativeTotal = Object.values(config.formative).reduce((sum, val) => sum + val, 0);
    const summativeTotal = Object.values(config.summative).reduce((sum, val) => sum + val, 0);
    return { formative: formativeTotal, summative: summativeTotal };
  };

  // Load data on app start
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const studentsData = await AsyncStorage.getItem('students');
      const marksDataStorage = await AsyncStorage.getItem('marksData');
      const weightConfigsData = await AsyncStorage.getItem('classWeightConfigs');
      
      if (studentsData) setStudents(JSON.parse(studentsData));
      if (marksDataStorage) setMarksData(JSON.parse(marksDataStorage));
      if (weightConfigsData) {
        setClassWeightConfigs(JSON.parse(weightConfigsData));
      }
    } catch (error) {
      Alert.alert('त्रुटी', 'डेटा लोड करताना समस्या आली');
    }
  };

  const saveData = async () => {
    try {
      await AsyncStorage.setItem('students', JSON.stringify(students));
      await AsyncStorage.setItem('marksData', JSON.stringify(marksData));
      await AsyncStorage.setItem('classWeightConfigs', JSON.stringify(classWeightConfigs));
    } catch (error) {
      Alert.alert('त्रुटी', 'डेटा सेव्ह करताना समस्या आली');
    }
  };

  // Import students from Firebase
  const importStudentsFromFirebase = async () => {
    setIsImporting(true);
    try {
      // Get general register data from Firebase
      const registerSnapshot = await get(ref(db, 'general-register'));
      const registerData = registerSnapshot.exists() ? registerSnapshot.val() : {};
      
      if (Object.keys(registerData).length === 0) {
        Alert.alert('माहिती नाही', 'Firebase मध्ये कोणतेही विद्यार्थी सापडले नाहीत');
        return;
      }

      // Convert Firebase data to our Student format
      const importedStudents: Student[] = Object.entries(registerData).map(([id, student]: [string, any]) => ({
        id,
        name: student.fullName || '',
        rollNumber: student.rollNo || '',
        class: `${student.currentClass || ''}-${student.division || ''}`,
        registerNo: student.registerNo || '',
        motherName: student.motherName || '',
        dob: student.dob || '',
        gender: student.gender || '',
        division: student.division || '',
      }));

      // Sort by roll number
      importedStudents.sort((a, b) => {
        const aRoll = parseInt(a.rollNumber) || 999;
        const bRoll = parseInt(b.rollNumber) || 999;
        return aRoll - bRoll;
      });

      // Merge with existing students (avoid duplicates)
      const existingIds = new Set(students.map(s => s.id));
      const newStudents = importedStudents.filter(s => !existingIds.has(s.id));
      
      if (newStudents.length === 0) {
        Alert.alert('अपडेट नाही', 'सर्व विद्यार्थी आधीच आयात केले आहेत');
        return;
      }

      const updatedStudents = [...students, ...newStudents];
      setStudents(updatedStudents);
      await AsyncStorage.setItem('students', JSON.stringify(updatedStudents));
      
      Alert.alert(
        'यशस्वी!', 
        `${newStudents.length} नवीन विद्यार्थी आयात केले गेले.\nएकूण: ${updatedStudents.length} विद्यार्थी`
      );
    } catch (error) {
      console.error('Error importing students:', error);
      Alert.alert('त्रुटी', 'विद्यार्थी आयात करताना समस्या आली');
    } finally {
      setIsImporting(false);
    }
  };

  const addStudent = () => {
    if (!newStudentName || !newStudentRoll || !newStudentClass) {
      Alert.alert('त्रुटी', 'कृपया सर्व माहिती भरा');
      return;
    }

    const newStudent: Student = {
      id: Date.now().toString(),
      name: newStudentName,
      rollNumber: newStudentRoll,
      class: newStudentClass,
      registerNo: '',
      motherName: '',
      dob: '',
      gender: '',
      division: '',
    };

    setStudents([...students, newStudent]);
    setNewStudentName('');
    setNewStudentRoll('');
    setNewStudentClass('');
    setShowAddStudent(false);
    saveData();
  };

  const getStudentMarks = (studentId: string, semester: 'first' | 'second'): StudentMarks | null => {
    return marksData.find(m => m.studentId === studentId && m.semester === semester) || null;
  };

  const updateMarks = () => {
    if (!selectedStudent) return;

    const existingIndex = marksData.findIndex(
      m => m.studentId === selectedStudent.id && m.semester === selectedSemester
    );

    const existingMarks = getStudentMarks(selectedStudent.id, selectedSemester);
    
    const updatedMarks: StudentMarks = {
      studentId: selectedStudent.id,
      semester: selectedSemester,
      subjects: {
        marathi: selectedSubject === 'marathi' ? currentMarks : existingMarks?.subjects.marathi || {
          formative: {
            dailyObservation: 0, oralWork: 0, practicalExperiment: 0, projectActivity: 0,
            project: 0, writtenTest: 0, homework: 0, other: 0,
          },
          summative: { oral: 0, written: 0 }
        },
        mathematics: selectedSubject === 'mathematics' ? currentMarks : existingMarks?.subjects.mathematics || {
          formative: {
            dailyObservation: 0, oralWork: 0, practicalExperiment: 0, projectActivity: 0,
            project: 0, writtenTest: 0, homework: 0, other: 0,
          },
          summative: { oral: 0, written: 0 }
        },
        english: selectedSubject === 'english' ? currentMarks : existingMarks?.subjects.english || {
          formative: {
            dailyObservation: 0, oralWork: 0, practicalExperiment: 0, projectActivity: 0,
            project: 0, writtenTest: 0, homework: 0, other: 0,
          },
          summative: { oral: 0, written: 0 }
        },
        environmentalStudies: selectedSubject === 'environmentalStudies' ? currentMarks : existingMarks?.subjects.environmentalStudies || {
          formative: {
            dailyObservation: 0, oralWork: 0, practicalExperiment: 0, projectActivity: 0,
            project: 0, writtenTest: 0, homework: 0, other: 0,
          },
          summative: { oral: 0, written: 0 }
        },
        socialScience: selectedSubject === 'socialScience' ? currentMarks : existingMarks?.subjects.socialScience || {
          formative: {
            dailyObservation: 0, oralWork: 0, practicalExperiment: 0, projectActivity: 0,
            project: 0, writtenTest: 0, homework: 0, other: 0,
          },
          summative: { oral: 0, written: 0 }
        },
      },
    };

    if (existingIndex >= 0) {
      const newMarksData = [...marksData];
      newMarksData[existingIndex] = updatedMarks;
      setMarksData(newMarksData);
    } else {
      setMarksData([...marksData, updatedMarks]);
    }

    setShowMarksEntry(false);
    saveData();
    Alert.alert('यशस्वी', 'गुण यशस्वीरित्या अपडेट झाले');
  };

  const calculateTotal = (marks: SubjectMarks, studentClass: string): number => {
    const weightConfig = getWeightConfigForClass(studentClass);
    
    // Calculate formative total (each component out of its assigned marks)
    const formativeTotal = Object.keys(marks.formative).reduce((total, key) => {
      const markKey = key as keyof FormativeMarks;
      const maxMarks = weightConfig.formative[markKey];
      const actualMarks = Math.min(marks.formative[markKey], maxMarks); // Cap at max marks
      return total + actualMarks;
    }, 0);

    // Calculate summative total (each component out of its assigned marks)
    const oralMarks = Math.min(marks.summative.oral, weightConfig.summative.oral);
    const writtenMarks = Math.min(marks.summative.written, weightConfig.summative.written);
    const summativeTotal = oralMarks + writtenMarks;

    return formativeTotal + summativeTotal;
  };

  const openMarksEntry = (student: Student) => {
    setSelectedStudent(student);
    const existingMarks = getStudentMarks(student.id, selectedSemester);
    if (existingMarks) {
      setCurrentMarks(existingMarks.subjects[selectedSubject]);
    } else {
      setCurrentMarks({
        formative: {
          dailyObservation: 0,
          oralWork: 0,
          practicalExperiment: 0,
          projectActivity: 0,
          project: 0,
          writtenTest: 0,
          homework: 0,
          other: 0,
        },
        summative: {
          oral: 0,
          written: 0,
        },
      });
    }
    setShowMarksEntry(true);
  };

  const updateClassWeightConfig = (classNumber: string, key: string, value: number, type: 'formative' | 'summative') => {
    setClassWeightConfigs(prev => ({
      ...prev,
      [classNumber]: {
        ...prev[classNumber],
        [type]: {
          ...prev[classNumber][type],
          [key]: value,
        },
      },
    }));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>शिक्षण मूल्यमापन प्रणाली</Text>
      
      {/* Import Button */}
      <TouchableOpacity 
        style={styles.importButton} 
        onPress={importStudentsFromFirebase}
        disabled={isImporting}
      >
        {isImporting ? (
          <View style={styles.importingContainer}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.importButtonText}>आयात होत आहे...</Text>
          </View>
        ) : (
          <Text style={styles.importButtonText}>🔄 Firebase मधून विद्यार्थी आयात करा</Text>
        )}
      </TouchableOpacity>
      
      {/* Semester Selection */}
      <View style={styles.semesterContainer}>
        <TouchableOpacity
          style={[styles.semesterButton, selectedSemester === 'first' && styles.selectedSemester]}
          onPress={() => setSelectedSemester('first')}
        >
          <Text style={styles.semesterText}>प्रथम सत्र</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.semesterButton, selectedSemester === 'second' && styles.selectedSemester]}
          onPress={() => setSelectedSemester('second')}
        >
          <Text style={styles.semesterText}>द्वितीय सत्र</Text>
        </TouchableOpacity>
      </View>

      {/* Subject Selection */}
      <View style={styles.subjectContainer}>
        <Text style={styles.label}>विषय निवडा:</Text>
        <Picker
          selectedValue={selectedSubject}
          style={styles.picker}
          onValueChange={(itemValue) => setSelectedSubject(itemValue)}
        >
          {Object.entries(subjectNames).map(([key, value]) => (
            <Picker.Item key={key} label={value} value={key} />
          ))}
        </Picker>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={() => setShowAddStudent(true)}>
          <Text style={styles.buttonText}>नवीन विद्यार्थी जोडा</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={() => setShowWeightConfig(true)}>
          <Text style={styles.buttonText}>वर्गानुसार भारांश</Text>
        </TouchableOpacity>
      </View>

      {/* Students List */}
      <ScrollView style={styles.studentsList}>
        <Text style={styles.sectionHeader}>विद्यार्थी यादी ({students.length})</Text>
        {students.map((student) => {
          const studentMarks = getStudentMarks(student.id, selectedSemester);
          const subjectMarks = studentMarks?.subjects[selectedSubject];
          const total = subjectMarks ? calculateTotal(subjectMarks, student.class) : 0;

          return (
            <TouchableOpacity
              key={student.id}
              style={styles.studentCard}
              onPress={() => openMarksEntry(student)}
            >
              <View>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.studentDetails}>
                  रोल क्र.: {student.rollNumber || 'नाही'} | इयत्ता: {student.class}
                  {student.registerNo && ` | रजि.: ${student.registerNo}`}
                </Text>
                <Text style={styles.subjectTotal}>{subjectNames[selectedSubject]}: {total.toFixed(2)} गुण</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Add Student Modal */}
      <Modal visible={showAddStudent} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>नवीन विद्यार्थी जोडा</Text>
            
            <TextInput
              style={styles.input}
              placeholder="विद्यार्थी नाव"
              value={newStudentName}
              onChangeText={setNewStudentName}
            />
            
            <TextInput
              style={styles.input}
              placeholder="रोल क्रमांक"
              value={newStudentRoll}
              onChangeText={setNewStudentRoll}
              keyboardType="numeric"
            />
            
            <TextInput
              style={styles.input}
              placeholder="इयत्ता (उदा: 5-अ)"
              value={newStudentClass}
              onChangeText={setNewStudentClass}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButton} onPress={addStudent}>
                <Text style={styles.buttonText}>जोडा</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAddStudent(false)}
              >
                <Text style={styles.buttonText}>रद्द करा</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Class-wise Weight Configuration Modal */}
      <Modal visible={showWeightConfig} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <ScrollView style={styles.modalContent}>
            <Text style={styles.modalHeader}>वर्गानुसार भारांश निश्चिती</Text>
            
            {/* Class Selection */}
            <View style={styles.classSelectionContainer}>
              <Text style={styles.label}>इयत्ता निवडा:</Text>
              <Picker
                selectedValue={selectedClass}
                style={styles.picker}
                onValueChange={(itemValue) => setSelectedClass(itemValue)}
              >
                {classOptions.map((option) => (
                  <Picker.Item key={option.value} label={option.label} value={option.value} />
                ))}
              </Picker>
            </View>

            {/* Current Class Distribution Info */}
            <View style={styles.distributionInfo}>
              <Text style={styles.distributionText}>
                सध्याचे वाटप - आकारिक: {getClassDistribution(selectedClass).formative} गुण, 
                संकलित: {getClassDistribution(selectedClass).summative} गुण
              </Text>
            </View>
            
            <Text style={styles.sectionHeader}>
              आकारिक मूल्यमापन - सध्या: {
                Object.values(classWeightConfigs[selectedClass].formative).reduce((sum, val) => sum + val, 0)
              } गुण
            </Text>
            {Object.entries(formativeCategories).map(([key, label]) => (
              <View key={key} style={styles.inputRow}>
                <Text style={styles.inputLabel}>{label}:</Text>
                <TextInput
                  style={styles.marksInput}
                  value={classWeightConfigs[selectedClass].formative[key as keyof FormativeMarks].toString()}
                  onChangeText={(text) => {
                    const value = parseInt(text) || 0;
                    updateClassWeightConfig(selectedClass, key, value, 'formative');
                  }}
                  keyboardType="numeric"
                />
                <Text style={styles.weightText}>गुण</Text>
              </View>
            ))}
            
            <Text style={styles.sectionHeader}>
              संकलित मूल्यमापन - सध्या: {
                Object.values(classWeightConfigs[selectedClass].summative).reduce((sum, val) => sum + val, 0)
              } गुण
            </Text>
            <View style={styles.inputRow}>
              <Text style={styles.inputLabel}>तोंडी:</Text>
              <TextInput
                style={styles.marksInput}
                value={classWeightConfigs[selectedClass].summative.oral.toString()}
                onChangeText={(text) => {
                  const value = parseInt(text) || 0;
                  updateClassWeightConfig(selectedClass, 'oral', value, 'summative');
                }}
                keyboardType="numeric"
              />
              <Text style={styles.weightText}>गुण</Text>
            </View>
            
            <View style={styles.inputRow}>
              <Text style={styles.inputLabel}>लेखी:</Text>
              <TextInput
                style={styles.marksInput}
                value={classWeightConfigs[selectedClass].summative.written.toString()}
                onChangeText={(text) => {
                  const value = parseInt(text) || 0;
                  updateClassWeightConfig(selectedClass, 'written', value, 'summative');
                }}
                keyboardType="numeric"
              />
              <Text style={styles.weightText}>गुण</Text>
            </View>
            
            <View style={styles.totalWeightContainer}>
              <Text style={styles.totalWeightText}>
                एकूण भारांश: {
                  Object.values(classWeightConfigs[selectedClass].formative).reduce((sum, val) => sum + val, 0) +
                  Object.values(classWeightConfigs[selectedClass].summative).reduce((sum, val) => sum + val, 0)
                } / १०० गुण
              </Text>
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButton} 
                onPress={() => {
                  saveData();
                  setShowWeightConfig(false);
                  Alert.alert('सेव्ह झाले!', `इ.${selectedClass} साठी भारांश निश्चिती अपडेट झाली`);
                }}
              >
                <Text style={styles.buttonText}>सेव्ह करा</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowWeightConfig(false)}
              >
                <Text style={styles.buttonText}>रद्द करा</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Marks Entry Modal */}
      <Modal visible={showMarksEntry} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <ScrollView style={styles.modalContent}>
            <Text style={styles.modalHeader}>
              {selectedStudent?.name} - {subjectNames[selectedSubject]} गुण
            </Text>
            
            {selectedStudent && (
              <>
                <View style={styles.classInfoContainer}>
                  <Text style={styles.classInfoText}>
                    इयत्ता: {selectedStudent.class} | 
                    आकारिक: {getClassDistribution(getClassNumber(selectedStudent.class)).formative} गुण | 
                    संकलित: {getClassDistribution(getClassNumber(selectedStudent.class)).summative} गुण
                  </Text>
                </View>
                
                <Text style={styles.sectionHeader}>
                  आकारिक मूल्यमापन (एकूण {Object.values(getWeightConfigForClass(selectedStudent.class).formative).reduce((sum, val) => sum + val, 0)} गुण)
                </Text>
                {Object.entries(formativeCategories).map(([key, label]) => {
                  const maxMarks = getWeightConfigForClass(selectedStudent.class).formative[key as keyof FormativeMarks];
                  return (
                    <View key={key} style={styles.inputRow}>
                      <Text style={styles.inputLabel}>
                        {label} (/{maxMarks}):
                      </Text>
                      <TextInput
                        style={styles.marksInput}
                        value={currentMarks.formative[key as keyof FormativeMarks].toString()}
                        onChangeText={(text) => {
                          const value = parseInt(text) || 0;
                          const finalValue = Math.min(value, maxMarks); // Don't allow more than max marks
                          setCurrentMarks({
                            ...currentMarks,
                            formative: {
                              ...currentMarks.formative,
                              [key]: finalValue,
                            },
                          });
                        }}
                        keyboardType="numeric"
                      />
                    </View>
                  );
                })}
                
                <Text style={styles.sectionHeader}>
                  संकलित मूल्यमापन (एकूण {Object.values(getWeightConfigForClass(selectedStudent.class).summative).reduce((sum, val) => sum + val, 0)} गुण)
                </Text>
                <View style={styles.inputRow}>
                  <Text style={styles.inputLabel}>तोंडी (/{getWeightConfigForClass(selectedStudent.class).summative.oral}):</Text>
                  <TextInput
                    style={styles.marksInput}
                    value={currentMarks.summative.oral.toString()}
                    onChangeText={(text) => {
                      const value = parseInt(text) || 0;
                      const finalValue = Math.min(value, getWeightConfigForClass(selectedStudent.class).summative.oral);
                      setCurrentMarks({
                        ...currentMarks,
                        summative: {
                          ...currentMarks.summative,
                          oral: finalValue,
                        },
                      });
                    }}
                    keyboardType="numeric"
                  />
                </View>
                
                <View style={styles.inputRow}>
                  <Text style={styles.inputLabel}>लेखी (/{getWeightConfigForClass(selectedStudent.class).summative.written}):</Text>
                  <TextInput
                    style={styles.marksInput}
                    value={currentMarks.summative.written.toString()}
                    onChangeText={(text) => {
                      const value = parseInt(text) || 0;
                      const finalValue = Math.min(value, getWeightConfigForClass(selectedStudent.class).summative.written);
                      setCurrentMarks({
                        ...currentMarks,
                        summative: {
                          ...currentMarks.summative,
                          written: finalValue,
                        },
                      });
                    }}
                    keyboardType="numeric"
                  />
                </View>
                
                <Text style={styles.totalText}>
                  एकूण गुण: {calculateTotal(currentMarks, selectedStudent.class).toFixed(2)} / {
                    Object.values(getWeightConfigForClass(selectedStudent.class).formative).reduce((sum, val) => sum + val, 0) +
                    Object.values(getWeightConfigForClass(selectedStudent.class).summative).reduce((sum, val) => sum + val, 0)
                  }
                </Text>
              </>
            )}
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButton} onPress={updateMarks}>
                <Text style={styles.buttonText}>सेव्ह करा</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowMarksEntry(false)}
              >
                <Text style={styles.buttonText}>रद्द करा</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
    paddingTop: 50,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  importButton: {
    backgroundColor: '#ff9800',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#ff9800',
  },
  importButtonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  importingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  semesterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  semesterButton: {
    backgroundColor: '#ddd',
    padding: 15,
    borderRadius: 10,
    flex: 0.45,
  },
  selectedSemester: {
    backgroundColor: '#4CAF50',
  },
  semesterText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  subjectContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  picker: {
    backgroundColor: '#fff',
    borderRadius: 5,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 10,
    flex: 0.48,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  studentsList: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  studentCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  studentName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  studentDetails: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  subjectTotal: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginTop: 5,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 5,
    marginBottom: 15,
    fontSize: 16,
  },
  classSelectionContainer: {
    marginBottom: 20,
  },
  distributionInfo: {
    backgroundColor: '#e8f5e8',
    padding: 10,
    borderRadius: 5,
    marginBottom: 15,
  },
  distributionText: {
    fontSize: 14,
    color: '#2e7d2e',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  inputLabel: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  marksInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    borderRadius: 5,
    fontSize: 16,
    width: 80,
    textAlign: 'center',
  },
  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
    color: '#4CAF50',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
  },
  modalButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    flex: 0.4,
  },
  cancelButton: {
    backgroundColor: '#f44336',
  },
  weightText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  totalWeightContainer: {
    backgroundColor: '#e3f2fd',
    padding: 15,
    borderRadius: 10,
    marginVertical: 15,
    borderWidth: 2,
    borderColor: '#2196f3',
  },
  totalWeightText: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1976d2',
  },
  classInfoContainer: {
    backgroundColor: '#fff3cd',
    padding: 10,
    borderRadius: 5,
    marginBottom: 15,
    borderLeft: 4,
    borderLeftColor: '#856404',
  },
  classInfoText: {
    fontSize: 14,
    color: '#856404',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});

export default MarksApp;