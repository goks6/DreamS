import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, FlatList, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { ref, onValue, set, push } from 'firebase/database';
import { db } from '@/firebase'; // Assuming '@/firebase' points to your firebase config

// Define interfaces for data structures
interface StudentProgress {
  id: string;
  generalRegisterNo: string;
  studentName: string;
  currentClass: string;
  division: string;
}

interface SubjectWeightage {
  formative: {
    dailyObservation: number; // दैनंदिन निरीक्षण
    oralWork: number; // तोंडी काम
    practicalExperiment: number; // प्रात्यक्षिक/प्रयोग
    projectActivity: number; // उपक्रम प्रकल्प
    writtenTest: number; // चाचणी लेखी
    homeworkAssignment: number; // स्वाध्याय कार्य
    other: number; // इतर
  };
  summative: {
    oral: number; // तोंडी
    practical: number; // प्रात्यक्षिक
    written: number; // लेखी
  };
}

interface AssessmentMarks {
  [studentId: string]: {
    formative1?: { [subject: string]: { [category: string]: string | number } };
    formative2?: { [subject: string]: { [category: string]: string | number } };
    test1?: { [subject: string]: string | number };
    test2?: { [subject: string]: string | number };
    semester1?: { [subject: string]: string | number };
    semester2?: { [subject: string]: string | number };
  };
}

interface StudentRemarks {
  [studentId: string]: {
    [subject: string]: string;
    overallBehavior?: string; // For overall behavior remarks as per screenshot
    overallStudy?: string; // For overall study remarks
  };
}

// Fixed weightage distribution based on class
const CLASS_WEIGHTAGES = {
  '१': { formativeTotal: 70, summativeTotal: 30 },
  '२': { formativeTotal: 70, summativeTotal: 30 },
  '३': { formativeTotal: 60, summativeTotal: 40 },
  '४': { formativeTotal: 60, summativeTotal: 40 },
  '५': { formativeTotal: 50, summativeTotal: 50 },
  '६': { formativeTotal: 50, summativeTotal: 50 },
  '७': { formativeTotal: 40, summativeTotal: 60 },
  '८': { formativeTotal: 40, summativeTotal: 60 },
  '९': { formativeTotal: 40, summativeTotal: 60 }, // Assuming 9th and 10th also follow 7th/8th pattern for now
  '१०': { formativeTotal: 40, summativeTotal: 60 },
};

const subjects = ['प्रथम भाषा मराठी', 'द्वितीय भाषा हिंदी', 'तृतीय भाषा इंग्रजी', 'गणित', 'विज्ञान / प.अ. / शारीरिक', 'इतिहास / नागरिकशास्त्र', 'भूगोल', 'कला', 'कार्यानुभव', 'शा. शिक्षण व आरोग्य', 'विशेष प्रगती']; // Example subjects
const classOptions = ['१', '२', '३', '४', '५', '६', '७', '८', '९', '१०']; // Available classes from General Register

type Tab = 'import' | 'weightage' | 'formative1' | 'formative2' | 'test1' | 'test2' | 'semester' | 'remarks';

const ProgressReport = () => {
  const [activeTab, setActiveTab] = useState<Tab>('import');
  const [students, setStudents] = useState<StudentProgress[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [subjectWeightages, setSubjectWeightages] = useState<{ [subject: string]: SubjectWeightage }>({});
  const [assessmentMarks, setAssessmentMarks] = useState<AssessmentMarks>({});
  const [studentRemarks, setStudentRemarks] = useState<StudentRemarks>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [dataLoaded, setDataLoaded] = useState<boolean>(false);

  const initialWeightage: SubjectWeightage = {
    formative: { dailyObservation: 0, oralWork: 0, practicalExperiment: 0, projectActivity: 0, writtenTest: 0, homeworkAssignment: 0, other: 0 },
    summative: { oral: 0, practical: 0, written: 0 },
  };

  // --- Fetch Students from General Register ---
  useEffect(() => {
    console.log('Attempting to fetch students from general-register...');
    setLoading(true);
    
    const studentsRef = ref(db, 'general-register');
    const unsubscribe = onValue(studentsRef, (snapshot) => {
      console.log('Firebase snapshot received:', snapshot.exists());
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        console.log('Raw Firebase data:', data);
        
        if (data && typeof data === 'object') {
          const loadedStudents: StudentProgress[] = Object.entries(data).map(([id, value]: [string, any]) => {
            console.log('Processing student:', id, value);
            return {
              id,
              generalRegisterNo: value.generalRegisterNo || value.registerNo || 'N/A',
              studentName: value.studentName || value.name || 'अनामित',
              currentClass: value.currentClass || value.class || value.std || '',
              division: value.division || value.div || '',
            };
          });
          
          console.log('Loaded students:', loadedStudents.length, loadedStudents);
          setStudents(loadedStudents);
          setDataLoaded(true);
        } else {
          console.log('Data exists but is not an object');
          setStudents([]);
        }
      } else {
        console.log('No data found in general-register');
        setStudents([]);
      }
      setLoading(false);
    }, (error) => {
      console.error('Firebase error:', error);
      Alert.alert("त्रुटी", `डेटा लोड करण्यात त्रुटी: ${error.message}`);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // --- Fetch Weightages, Marks, and Remarks for selected class and subject ---
  useEffect(() => {
    if (!selectedClass) return;

    // Fetch Weightages
    const weightageRef = ref(db, `progressReports/${selectedClass}/weightages`);
    const unsubscribeWeightage = onValue(weightageRef, (snapshot) => {
      const data = snapshot.val();
      setSubjectWeightages(data || {});
    });

    // Fetch Assessment Marks
    const marksRef = ref(db, `progressReports/${selectedClass}/marks`);
    const unsubscribeMarks = onValue(marksRef, (snapshot) => {
      const data = snapshot.val();
      setAssessmentMarks(data || {});
    });

    // Fetch Remarks
    const remarksRef = ref(db, `progressReports/${selectedClass}/remarks`);
    const unsubscribeRemarks = onValue(remarksRef, (snapshot) => {
      const data = snapshot.val();
      setStudentRemarks(data || {});
    });

    return () => {
      unsubscribeWeightage();
      unsubscribeMarks();
      unsubscribeRemarks();
    };
  }, [selectedClass]);

  const handleClassChange = (itemValue: string) => {
    setSelectedClass(itemValue);
    setSelectedSubject(''); // Reset subject when class changes
  };

  const handleSubjectChange = (itemValue: string) => {
    setSelectedSubject(itemValue);
  };

  // Debug function to check Firebase connection
  const testFirebaseConnection = async () => {
    try {
      console.log('Testing Firebase connection...');
      const testRef = ref(db, '.info/connected');
      onValue(testRef, (snapshot) => {
        const connected = snapshot.val();
        console.log('Firebase connected:', connected);
        Alert.alert("Firebase स्थिती", connected ? "Firebase जोडले आहे" : "Firebase जोडले नाही");
      });
    } catch (error: any) {
      console.error('Firebase connection error:', error);
      Alert.alert("Firebase त्रुटी", error.message);
    }
  };

  // --- Weightage (भारांश) Logic ---
  const handleWeightageChange = useCallback((
    type: 'formative' | 'summative',
    category: keyof SubjectWeightage['formative'] | keyof SubjectWeightage['summative'],
    value: string
  ) => {
    setSubjectWeightages(prev => {
      const currentSubjectWeightage = prev[selectedSubject] || JSON.parse(JSON.stringify(initialWeightage));
      const updatedValue = parseInt(value || '0', 10);

      // Check for class-based total limits
      const classLimits = CLASS_WEIGHTAGES[selectedClass as keyof typeof CLASS_WEIGHTAGES];
      if (!classLimits) {
        Alert.alert("त्रुटी", "कृपया योग्य इयत्ता निवडा.");
        return prev;
      }

      let newFormativeTotal = 0;
      let newSummativeTotal = 0;

      if (type === 'formative') {
        currentSubjectWeightage.formative = { ...currentSubjectWeightage.formative, [category]: updatedValue };
        newFormativeTotal = Object.values(currentSubjectWeightage.formative).reduce((sum, val) => sum + (val as number), 0);
        newSummativeTotal = Object.values(currentSubjectWeightage.summative).reduce((sum, val) => sum + (val as number), 0);
      } else { // summative
        currentSubjectWeightage.summative = { ...currentSubjectWeightage.summative, [category]: updatedValue };
        newSummativeTotal = Object.values(currentSubjectWeightage.summative).reduce((sum, val) => sum + (val as number), 0);
        newFormativeTotal = Object.values(currentSubjectWeightage.formative).reduce((sum, val) => sum + (val as number), 0);
      }

      if (newFormativeTotal > classLimits.formativeTotal) {
        Alert.alert("त्रुटी", `आकारिक गुणांची बेरीज ${classLimits.formativeTotal} पेक्षा जास्त नसावी.`);
        return prev;
      }
      if (newSummativeTotal > classLimits.summativeTotal) {
        Alert.alert("त्रुटी", `संकलित गुणांची बेरीज ${classLimits.summativeTotal} पेक्षा जास्त नसावी.`);
        return prev;
      }

      const totalOverall = newFormativeTotal + newSummativeTotal;
      if (totalOverall > 100) {
        Alert.alert("त्रुटी", "आकारिक आणि संकलित गुणांची एकूण बेरीज 100 पेक्षा जास्त नसावी.");
        return prev;
      }

      return {
        ...prev,
        [selectedSubject]: currentSubjectWeightage,
      };
    });
  }, [selectedClass, selectedSubject, initialWeightage]);

  const saveWeightages = async () => {
    if (!selectedClass || !selectedSubject) {
      Alert.alert("त्रुटी", "कृपया इयत्ता आणि विषय निवडा.");
      return;
    }
    const classLimits = CLASS_WEIGHTAGES[selectedClass as keyof typeof CLASS_WEIGHTAGES];
    const currentSubjectWeightage = subjectWeightages[selectedSubject];

    if (!classLimits || !currentSubjectWeightage) {
        Alert.alert("त्रुटी", "वजन तपासण्यासाठी आवश्यक माहिती उपलब्ध नाही.");
        return;
    }

    const formativeSum = Object.values(currentSubjectWeightage.formative).reduce((sum, val) => sum + (val as number), 0);
    const summativeSum = Object.values(currentSubjectWeightage.summative).reduce((sum, val) => sum + (val as number), 0);

    if (formativeSum !== classLimits.formativeTotal || summativeSum !== classLimits.summativeTotal || (formativeSum + summativeSum) !== 100) {
        Alert.alert("त्रुटी", `गुणांची बेरीज योग्य नाही. आकारिक ${classLimits.formativeTotal} आणि संकलित ${classLimits.summativeTotal} (एकूण 100) असावी.`);
        return;
    }

    try {
      await set(ref(db, `progressReports/${selectedClass}/weightages/${selectedSubject}`), currentSubjectWeightage);
      Alert.alert("यशस्वी", "गुणांकन पद्धत यशस्वीरित्या जतन केली.");
    } catch (error: any) {
      Alert.alert("त्रुटी", `गुणांकन पद्धत जतन करण्यात अयशस्वी: ${error.message}`);
    }
  };

  // --- Assessment Marks Logic (Formative & Test) ---
  const handleMarkChange = useCallback((
    studentId: string,
    assessmentType: 'formative1' | 'formative2' | 'test1' | 'test2',
    subject: string,
    categoryOrSubtype: string, // For formative, this is the category (e.g., 'dailyObservation'), for test it's just the subject
    value: string
  ) => {
    setAssessmentMarks(prev => {
      const studentMarks = prev[studentId] || {};
      const updatedValue = parseInt(value || '0', 10);
      const maxMarksForSubject = (subjectWeightages[subject]?.[assessmentType === 'test1' || assessmentType === 'test2' ? 'summative' : 'formative'] as any)?.[categoryOrSubtype] || 0; // Get max marks from weightage

      // Validate marks against max marks
      if (updatedValue > maxMarksForSubject) {
        Alert.alert("त्रुटी", `गुणांकन ${maxMarksForSubject} पेक्षा जास्त नसावे.`);
        return prev;
      }

      let updatedStudentMarks = { ...studentMarks };

      if (assessmentType.includes('formative')) {
        updatedStudentMarks = {
          ...updatedStudentMarks,
          [assessmentType]: {
            ...(updatedStudentMarks[assessmentType] || {}),
            [subject]: {
              ...(updatedStudentMarks[assessmentType]?.[subject] || {}),
              [categoryOrSubtype]: updatedValue,
            },
          },
        };
      } else { // test1 or test2
        updatedStudentMarks = {
          ...updatedStudentMarks,
          [assessmentType]: {
            ...(updatedStudentMarks[assessmentType] || {}),
            [subject]: updatedValue,
          },
        };
      }

      return {
        ...prev,
        [studentId]: updatedStudentMarks,
      };
    });
  }, [subjectWeightages]);

  const saveAssessmentMarks = async (assessmentType: 'formative1' | 'formative2' | 'test1' | 'test2') => {
    if (!selectedClass || !selectedSubject) {
      Alert.alert("त्रुटी", "कृपया इयत्ता आणि विषय निवडा.");
      return;
    }
    try {
      await set(ref(db, `progressReports/${selectedClass}/marks`), assessmentMarks);
      Alert.alert("यशस्वी", "गुण यशस्वीरित्या जतन केले.");
    } catch (error: any) {
      Alert.alert("त्रुटी", `गुण जतन करण्यात अयशस्वी: ${error.message}`);
    }
  };

  // --- Remarks (नोंदी) Logic ---
  const handleRemarkChange = useCallback((studentId: string, remarkKey: string, value: string) => {
    setStudentRemarks(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [remarkKey]: value,
      },
    }));
  }, []);

  const saveRemarks = async () => {
    if (!selectedClass) {
      Alert.alert("त्रुटी", "कृपया इयत्ता निवडा.");
      return;
    }
    try {
      await set(ref(db, `progressReports/${selectedClass}/remarks`), studentRemarks);
      Alert.alert("यशस्वी", "नोंदी यशस्वीरित्या जतन केल्या.");
    } catch (error: any) {
      Alert.alert("त्रुटी", `नोंदी जतन करण्यात अयशस्वी: ${error.message}`);
    }
  };

  // --- Calculate Semester Marks ---
  const calculateSemesterMarks = useCallback((studentId: string, semester: 'semester1' | 'semester2', currentSubject: string): number => {
    const studentData = assessmentMarks[studentId];
    if (!studentData || !subjectWeightages[currentSubject]) return 0;

    const subjectWeight = subjectWeightages[currentSubject];
    const classLimits = CLASS_WEIGHTAGES[selectedClass as keyof typeof CLASS_WEIGHTAGES];

    if (!classLimits) return 0; // Should not happen if class is selected

    let totalFormativeMarks = 0;
    let totalSummativeMarks = 0;

    // Formative Calculation
    const formativeData = semester === 'semester1' ? studentData.formative1 : studentData.formative2;
    if (formativeData && formativeData[currentSubject]) {
      const formativeCategories = Object.keys(subjectWeight.formative);
      formativeCategories.forEach(cat => {
        totalFormativeMarks += (formativeData[currentSubject]?.[cat as keyof SubjectWeightage['formative']] as number) || 0;
      });
    }

    // Test (Summative) Calculation
    const testData = semester === 'semester1' ? studentData.test1 : studentData.test2;
    if (testData && testData[currentSubject]) {
      totalSummativeMarks += (testData[currentSubject] as number) || 0;
    }

    let sumFormativeCategoryMarks = 0;
    if (formativeData && formativeData[currentSubject]) {
        Object.values(formativeData[currentSubject]).forEach(mark => {
            sumFormativeCategoryMarks += (mark as number);
        });
    }

    let sumSummativeCategoryMarks = 0;
    if (testData && testData[currentSubject]) {
      sumSummativeCategoryMarks = (testData[currentSubject] as number);
    }

    const finalSubjectMark = (sumFormativeCategoryMarks + sumSummativeCategoryMarks); // This sums up to 100 if marks are entered out of total weightage

    return finalSubjectMark;

  }, [assessmentMarks, subjectWeightages, selectedClass]);

  // --- Render Functions for Tabs ---

  const renderImportTab = () => {
    const studentsInClass = students.filter(s => s.currentClass === selectedClass);
    
    return (
      <View style={styles.tabContent}>
        <Text style={styles.sectionTitle}>विद्यार्थी इंपोर्ट करा</Text>
        
        {/* Debug Information */}
        <View style={styles.debugContainer}>
          <Text style={styles.debugText}>डेटाबेस स्थिती: {dataLoaded ? 'लोड झाले' : 'लोड होत आहे...'}</Text>
          <Text style={styles.debugText}>एकूण विद्यार्थी: {students.length}</Text>
          <TouchableOpacity style={styles.debugButton} onPress={testFirebaseConnection}>
            <Text style={styles.buttonText}>Firebase जोडणी तपासा</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={selectedClass}
            onValueChange={handleClassChange}
            style={styles.picker}>
            <Picker.Item label="-- इयत्ता निवडा --" value="" />
            {classOptions.map(cls => (
              <Picker.Item key={cls} label={`इयत्ता ${cls}`} value={cls} />
            ))}
          </Picker>
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>डेटा लोड होत आहे...</Text>
          </View>
        )}

        {selectedClass ? (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              इयत्ता {selectedClass} मधील विद्यार्थी संख्या: {studentsInClass.length}
            </Text>
            {studentsInClass.length > 0 ? (
              <>
                <Text style={styles.infoText}>
                  शिक्षक आता इतर टॅबमधून विद्यार्थ्यांची प्रगती नोंदवू शकतात.
                </Text>
                <ScrollView style={styles.studentList} nestedScrollEnabled>
                  {studentsInClass.map((student, index) => (
                    <View key={student.id} style={styles.studentItem}>
                      <Text style={styles.studentText}>
                        {index + 1}. {student.studentName} (रजि.नं: {student.generalRegisterNo})
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </>
            ) : (
              <Text style={styles.warningText}>या इयत्तेत कोणतेही विद्यार्थी आढळले नाहीत.</Text>
            )}
          </View>
        ) : (
          <Text style={styles.infoText}>कृपया प्रगती अहवालासाठी इयत्ता निवडा.</Text>
        )}

        {/* Show all students for debugging */}
        {students.length > 0 && (
          <View style={styles.debugSection}>
            <Text style={styles.debugTitle}>सर्व विद्यार्थी (डिबग):</Text>
            <ScrollView style={styles.debugStudentList} nestedScrollEnabled>
              {students.map((student, index) => (
                <View key={student.id} style={styles.debugStudentItem}>
                  <Text style={styles.debugStudentText}>
                    {index + 1}. {student.studentName} - इयत्ता: {student.currentClass || 'निर्दिष्ट नाही'}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  const renderWeightageTab = () => {
    const currentSubjectWeightage = subjectWeightages[selectedSubject] || initialWeightage;
    const classLimits = CLASS_WEIGHTAGES[selectedClass as keyof typeof CLASS_WEIGHTAGES];

    if (!selectedClass || !selectedSubject) {
      return <Text style={styles.placeholderText}>कृपया इयत्ता आणि विषय निवडा.</Text>;
    }

    const formativeCategories = [
      { key: 'dailyObservation', label: 'दैनंदिन निरीक्षण' },
      { key: 'oralWork', label: 'तोंडी काम' },
      { key: 'practicalExperiment', label: 'प्रात्यक्षिक/प्रयोग' },
      { key: 'projectActivity', label: 'उपक्रम प्रकल्प' },
      { key: 'writtenTest', label: 'चाचणी लेखी' },
      { key: 'homeworkAssignment', label: 'स्वाध्याय कार्य' },
      { key: 'other', label: 'इतर' },
    ];
    const summativeCategories = [
      { key: 'oral', label: 'तोंडी' },
      { key: 'practical', label: 'प्रात्यक्षिक' },
      { key: 'written', label: 'लेखी' },
    ];

    const currentFormativeSum = Object.values(currentSubjectWeightage.formative).reduce((sum, val) => sum + (val as number), 0);
    const currentSummativeSum = Object.values(currentSubjectWeightage.summative).reduce((sum, val) => sum + (val as number), 0);
    const totalSum = currentFormativeSum + currentSummativeSum;

    return (
      <ScrollView style={styles.tabContent}>
        <Text style={styles.sectionTitle}>भारांश (गुणांकन पद्धत)</Text>
        <Text style={styles.subTitle}>{selectedSubject} साठी</Text>
        {classLimits && (
          <Text style={styles.infoText}>
            या इयत्तेसाठी आकारिक एकूण: {classLimits.formativeTotal}, संकलित एकूण: {classLimits.summativeTotal}
          </Text>
        )}

        {/* Formative Weightage */}
        <View style={styles.weightageSection}>
          <Text style={styles.weightageTitle}>आकारिक ({currentFormativeSum} / {classLimits?.formativeTotal || 'N/A'})</Text>
          {formativeCategories.map(cat => (
            <View key={cat.key} style={styles.weightageInputRow}>
              <Text style={styles.weightageLabel}>{cat.label}:</Text>
              <TextInput
                style={styles.weightageInput}
                keyboardType="numeric"
                value={String((currentSubjectWeightage.formative as any)[cat.key])}
                onChangeText={(text) => handleWeightageChange('formative', cat.key as keyof SubjectWeightage['formative'], text)}
              />
            </View>
          ))}
        </View>

        {/* Summative Weightage */}
        <View style={styles.weightageSection}>
          <Text style={styles.weightageTitle}>संकलित ({currentSummativeSum} / {classLimits?.summativeTotal || 'N/A'})</Text>
          {summativeCategories.map(cat => (
            <View key={cat.key} style={styles.weightageInputRow}>
              <Text style={styles.weightageLabel}>{cat.label}:</Text>
              <TextInput
                style={styles.weightageInput}
                keyboardType="numeric"
                value={String((currentSubjectWeightage.summative as any)[cat.key])}
                onChangeText={(text) => handleWeightageChange('summative', cat.key as keyof SubjectWeightage['summative'], text)}
              />
            </View>
          ))}
        </View>

        <Text style={styles.totalWeightage}>एकूण बेरीज: {totalSum} / 100</Text>
        <TouchableOpacity style={styles.saveButton} onPress={saveWeightages}>
          <Text style={styles.buttonText}>जतन करा</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  };

  const renderAssessmentTab = (assessmentType: 'formative1' | 'formative2' | 'test1' | 'test2') => {
    if (!selectedClass || !selectedSubject) {
      return <Text style={styles.placeholderText}>कृपया इयत्ता आणि विषय निवडा.</Text>;
    }

    const studentsInClass = students.filter(s => s.currentClass === selectedClass);
    const currentSubjectWeightage = subjectWeightages[selectedSubject];

    if (!currentSubjectWeightage) {
      return <Text style={styles.placeholderText}>या विषयासाठी गुणांकन पद्धत (भारांश) सेट करा.</Text>;
    }

    let categories: { key: string; label: string; max: number }[] = [];
    if (assessmentType.includes('formative')) {
      categories = [
        { key: 'dailyObservation', label: 'दैनंदिन निरीक्षण', max: currentSubjectWeightage.formative.dailyObservation },
        { key: 'oralWork', label: 'तोंडी काम', max: currentSubjectWeightage.formative.oralWork },
        { key: 'practicalExperiment', label: 'प्रात्यक्षिक/प्रयोग', max: currentSubjectWeightage.formative.practicalExperiment },
        { key: 'projectActivity', label: 'उपक्रम प्रकल्प', max: currentSubjectWeightage.formative.projectActivity },
        { key: 'writtenTest', label: 'चाचणी लेखी', max: currentSubjectWeightage.formative.writtenTest },
        { key: 'homeworkAssignment', label: 'स्वाध्याय कार्य', max: currentSubjectWeightage.formative.homeworkAssignment },
        { key: 'other', label: 'इतर', max: currentSubjectWeightage.formative.other },
      ];
    } else { // test1 or test2 - Assuming a single total input for the test
      categories = [
        { key: 'total', label: 'एकूण गुण', max: currentSubjectWeightage.summative.written }, // Assuming "written" part of summative is the primary test component
      ];
    }

    return (
      <FlatList
        data={studentsInClass}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={() => (
          <View style={styles.marksTableHeader}>
            <Text style={[styles.marksTableHeaderText, { flex: 2 }]}>विद्यार्थी</Text>
            {categories.map(cat => (
              <Text key={cat.key} style={[styles.marksTableHeaderText, { flex: 1 }]}>
                {cat.label} ({cat.max})
              </Text>
            ))}
          </View>
        )}
        renderItem={({ item: student }) => (
          <View style={styles.marksTableRow}>
            <Text style={[styles.marksStudentName, { flex: 2 }]}>{student.studentName}</Text>
            {categories.map(cat => (
              <TextInput
                key={cat.key}
                style={[styles.marksInput, { flex: 1 }]}
                keyboardType="numeric"
                value={
                  assessmentType.includes('formative')
                    ? String(assessmentMarks[student.id]?.[assessmentType]?.[selectedSubject]?.[cat.key as keyof SubjectWeightage['formative']] || '')
                    : String(assessmentMarks[student.id]?.[assessmentType]?.[selectedSubject] || '') // For test, assuming direct total
                }
                onChangeText={(text) => handleMarkChange(
                  student.id,
                  assessmentType,
                  selectedSubject,
                  assessmentType.includes('formative') ? cat.key : 'total', // Pass 'total' for tests
                  text
                )}
              />
            ))}
          </View>
        )}
        ListFooterComponent={() => (
          <TouchableOpacity style={styles.saveButton} onPress={() => saveAssessmentMarks(assessmentType)}>
            <Text style={styles.buttonText}>गुण जतन करा</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.tabContent}
      />
    );
  };

  const renderSemesterTab = () => {
    if (!selectedClass || !selectedSubject) {
      return <Text style={styles.placeholderText}>कृपया इयत्ता आणि विषय निवडा.</Text>;
    }

    const studentsInClass = students.filter(s => s.currentClass === selectedClass);

    return (
      <FlatList
        data={studentsInClass}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={() => (
          <View style={styles.marksTableHeader}>
            <Text style={[styles.marksTableHeaderText, { flex: 3 }]}>विद्यार्थी</Text>
            <Text style={[styles.marksTableHeaderText, { flex: 1 }]}>प्रथम सत्र</Text>
            <Text style={[styles.marksTableHeaderText, { flex: 1 }]}>द्वितीय सत्र</Text>
          </View>
        )}
        renderItem={({ item: student }) => (
          <View style={styles.marksTableRow}>
            <Text style={[styles.marksStudentName, { flex: 3 }]}>{student.studentName}</Text>
            <Text style={[styles.marksInput, { flex: 1, backgroundColor: '#e0e0e0' }]}>
              {calculateSemesterMarks(student.id, 'semester1', selectedSubject)}
            </Text>
            <Text style={[styles.marksInput, { flex: 1, backgroundColor: '#e0e0e0' }]}>
              {calculateSemesterMarks(student.id, 'semester2', selectedSubject)}
            </Text>
          </View>
        )}
        contentContainerStyle={styles.tabContent}
      />
    );
  };

  const renderRemarksTab = () => {
    if (!selectedClass) {
      return <Text style={styles.placeholderText}>कृपया इयत्ता निवडा.</Text>;
    }

    const studentsInClass = students.filter(s => s.currentClass === selectedClass);

    return (
      <FlatList
        data={studentsInClass}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={() => (
          <Text style={styles.sectionTitle}>नोंदी (शेरे)</Text>
        )}
        renderItem={({ item: student }) => (
          <View style={styles.remarkCard}>
            <Text style={styles.remarkStudentName}>{student.studentName}</Text>
            <Text style={styles.remarkLabel}>एकूण वर्तन नोंदी:</Text>
            <TextInput
              style={styles.remarkInput}
              multiline
              numberOfLines={3}
              value={studentRemarks[student.id]?.overallBehavior || ''}
              onChangeText={(text) => handleRemarkChange(student.id, 'overallBehavior', text)}
              placeholder="वर्तनाबद्दल नोंदी"
            />
            <Text style={styles.remarkLabel}>एकूण अभ्यास नोंदी:</Text>
            <TextInput
              style={styles.remarkInput}
              multiline
              numberOfLines={3}
              value={studentRemarks[student.id]?.overallStudy || ''}
              onChangeText={(text) => handleRemarkChange(student.id, 'overallStudy', text)}
              placeholder="अभ्यासाबद्दल नोंदी"
            />
            {selectedSubject && (
              <>
                <Text style={styles.remarkLabel}>{selectedSubject} विषय नोंदी:</Text>
                <TextInput
                  style={styles.remarkInput}
                  multiline
                  numberOfLines={3}
                  value={studentRemarks[student.id]?.[selectedSubject] || ''}
                  onChangeText={(text) => handleRemarkChange(student.id, selectedSubject, text)}
                  placeholder={`${selectedSubject} बद्दल नोंदी`}
                />
              </>
            )}
          </View>
        )}
        ListFooterComponent={() => (
          <TouchableOpacity style={styles.saveButton} onPress={saveRemarks}>
            <Text style={styles.buttonText}>नोंदी जतन करा</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.tabContent}
      />
    );
  };

  return (
    <View style={styles.container}>
      {/* Header and Class/Subject Selectors */}
      <View style={styles.header}>
        <Text style={styles.mainTitle}>प्रगती अहवाल</Text>
        <View style={styles.pickerRow}>
          <Text style={styles.pickerLabel}>इयत्ता:</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedClass}
              onValueChange={handleClassChange}
              style={styles.picker}>
              <Picker.Item label="-- इयत्ता निवडा --" value="" />
              {classOptions.map(cls => (
                <Picker.Item key={cls} label={`इयत्ता ${cls}`} value={cls} />
              ))}
            </Picker>
          </View>
        </View>

        <View style={styles.pickerRow}>
          <Text style={styles.pickerLabel}>विषय:</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedSubject}
              onValueChange={handleSubjectChange}
              style={styles.picker}
              enabled={!!selectedClass} // Enable subject picker only if class is selected
              >
              <Picker.Item label="-- विषय निवडा --" value="" />
              {subjects.map(sub => (
                <Picker.Item key={sub} label={sub} value={sub} />
              ))}
            </Picker>
          </View>
        </View>

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
          <TouchableOpacity style={[styles.tab, activeTab === 'import' && styles.activeTab]} onPress={() => setActiveTab('import')}>
            <Text style={styles.tabText}>इम्पोर्ट</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'weightage' && styles.activeTab]}
            onPress={() => setActiveTab('weightage')}
            disabled={!selectedClass || !selectedSubject}>
            <Text style={styles.tabText}>भारांश</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'formative1' && styles.activeTab]}
            onPress={() => setActiveTab('formative1')}
            disabled={!selectedClass || !selectedSubject}>
            <Text style={styles.tabText}>अकारिक १</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'formative2' && styles.activeTab]}
            onPress={() => setActiveTab('formative2')}
            disabled={!selectedClass || !selectedSubject}>
            <Text style={styles.tabText}>अकारिक २</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'test1' && styles.activeTab]}
            onPress={() => setActiveTab('test1')}
            disabled={!selectedClass || !selectedSubject}>
            <Text style={styles.tabText}>चाचणी १</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'test2' && styles.activeTab]}
            onPress={() => setActiveTab('test2')}
            disabled={!selectedClass || !selectedSubject}>
            <Text style={styles.tabText}>चाचणी २</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'semester' && styles.activeTab]}
            onPress={() => setActiveTab('semester')}
            disabled={!selectedClass || !selectedSubject}>
            <Text style={styles.tabText}>सत्र गुण</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'remarks' && styles.activeTab]}
            onPress={() => setActiveTab('remarks')}
            disabled={!selectedClass}>
            <Text style={styles.tabText}>नोंदी</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Tab Content */}
      <View style={styles.contentArea}>
        {activeTab === 'import' && renderImportTab()}
        {activeTab === 'weightage' && renderWeightageTab()}
        {activeTab === 'formative1' && renderAssessmentTab('formative1')}
        {activeTab === 'formative2' && renderAssessmentTab('formative2')}
        {activeTab === 'test1' && renderAssessmentTab('test1')}
        {activeTab === 'test2' && renderAssessmentTab('test2')}
        {activeTab === 'semester' && renderSemesterTab()}
        {activeTab === 'remarks' && renderRemarksTab()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
    marginBottom: 10,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  pickerLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 10,
    color: '#555',
  },
  pickerContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
  },
  picker: {
    height: 40,
    width: '100%',
  },
  tabBar: {
    flexDirection: 'row',
    marginTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 5,
  },
  tab: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 4,
    marginBottom: 5,
  },
  activeTab: {
    backgroundColor: '#1976d2',
  },
  tabText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  contentArea: {
    flex: 1,
  },
  tabContent: {
    padding: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
    textAlign: 'center',
  },
  subTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#555',
  },
  infoBox: {
    backgroundColor: '#e3f2fd',
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    borderLeftWidth: 5,
    borderLeftColor: '#2196f3',
  },
  infoText: {
    fontSize: 15,
    color: '#3f51b5',
    lineHeight: 22,
  },
  warningText: {
    fontSize: 15,
    color: '#f44336',
    lineHeight: 22,
    fontWeight: 'bold',
  },
  placeholderText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#888',
    marginTop: 50,
  },
  // Debug styles
  debugContainer: {
    backgroundColor: '#fff3cd',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  debugText: {
    fontSize: 14,
    color: '#856404',
    marginBottom: 5,
  },
  debugButton: {
    backgroundColor: '#ffc107',
    padding: 8,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 8,
  },
  debugTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  debugSection: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  debugStudentList: {
    maxHeight: 200,
  },
  debugStudentItem: {
    backgroundColor: '#fff',
    padding: 8,
    marginVertical: 2,
    borderRadius: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#6c757d',
  },
  debugStudentText: {
    fontSize: 12,
    color: '#495057',
  },
  loadingContainer: {
    backgroundColor: '#d1ecf1',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 10,
  },
  loadingText: {
    fontSize: 16,
    color: '#0c5460',
    fontWeight: 'bold',
  },
  studentList: {
    maxHeight: 300,
    marginTop: 10,
  },
  studentItem: {
    backgroundColor: '#fff',
    padding: 10,
    marginVertical: 2,
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#28a745',
  },
  studentText: {
    fontSize: 14,
    color: '#333',
  },
  weightageSection: {
    marginBottom: 20,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  weightageTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#424242',
  },
  weightageInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  weightageLabel: {
    flex: 2,
    fontSize: 15,
    color: '#666',
  },
  weightageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 8,
    fontSize: 15,
    textAlign: 'center',
    backgroundColor: '#f9f9f9',
  },
  totalWeightage: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'right',
    marginTop: 15,
    color: '#333',
  },
  saveButton: {
    backgroundColor: '#4caf50',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  marksTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#e0e0e0',
    paddingVertical: 10,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    marginBottom: 5,
  },
  marksTableHeaderText: {
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
    fontSize: 14,
  },
  marksTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  marksStudentName: {
    paddingHorizontal: 5,
    fontSize: 14,
    color: '#444',
  },
  marksInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 5,
    fontSize: 14,
    textAlign: 'center',
    marginHorizontal: 2,
    backgroundColor: '#f9f9f9',
    minWidth: 50,
  },
  remarkCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  remarkStudentName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1976d2',
  },
  remarkLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
    color: '#555',
  },
  remarkInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#f9f9f9',
    fontSize: 14,
    minHeight: 60,
    textAlignVertical: 'top',
  },
});

export default ProgressReport;