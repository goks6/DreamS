import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView,
  RefreshControl,
  Share,
} from 'react-native';
import { getDatabase, ref, get, set } from 'firebase/database';
import { app } from '../../firebase';
import CheckBox from 'react-native-check-box';

const db = getDatabase(app);

export default function StudentInfo() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [pdfModalVisible, setPdfModalVisible] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedStudentsForPdf, setSelectedStudentsForPdf] = useState({});
  const [editData, setEditData] = useState({
    weight: '',
    height: '',
    rollNo: '',
  });

  // Close modal
  const closeModal = () => {
    setModalVisible(false);
    setSelectedStudent(null);
    setEditData({ weight: '', height: '', rollNo: '' });
  };

  // Fetch students from general register
  const fetchStudents = async () => {
    try {
      setLoading(true);
      
      // Get general register data
      const registerSnapshot = await get(ref(db, 'general-register'));
      const registerData = registerSnapshot.exists() ? registerSnapshot.val() : {};
      
      // Get all attendance records to calculate total present days
      const attendanceSnapshot = await get(ref(db, 'daily-attendance'));
      const attendanceData = attendanceSnapshot.exists() ? attendanceSnapshot.val() : {};
      
      // Get student additional info (weight, height)
      const studentInfoSnapshot = await get(ref(db, 'student-additional-info'));
      const studentInfoData = studentInfoSnapshot.exists() ? studentInfoSnapshot.val() : {};
      
      // Process student data
      const studentList = Object.entries(registerData).map(([id, student]) => {
        // Calculate total present days
        let totalPresentDays = 0;
        Object.values(attendanceData).forEach(dayData => {
          if (dayData[id] && dayData[id].status === 'P') {
            totalPresentDays++;
          }
        });
        
        // Get additional info
        const additionalInfo = studentInfoData[id] || {};
        
        return {
          id,
          fullName: student.fullName || '',
          registerNo: student.registerNo || '',
          rollNo: student.rollNo || '',
          motherName: student.motherName || '',
          dob: student.dob || '',
          dobWords: student.dobWords || '',
          gender: student.gender || '',
          currentClass: student.currentClass || '',
          division: student.division || '',
          weight: additionalInfo.weight || '',
          height: additionalInfo.height || '',
          totalPresentDays,
        };
      });
      
      // Sort by roll number first, then by register number
      studentList.sort((a, b) => {
        const aRoll = parseInt(a.rollNo) || 999;
        const bRoll = parseInt(b.rollNo) || 999;
        if (aRoll !== bRoll) return aRoll - bRoll;
        
        const aReg = parseInt(a.registerNo) || 0;
        const bReg = parseInt(b.registerNo) || 0;
        return aReg - bReg;
      });
      
      setStudents(studentList);
    } catch (error) {
      console.error('Error fetching student data:', error);
      Alert.alert('त्रुटी', 'विद्यार्थी माहिती लोड करताना त्रुटी झाली');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // Refresh function
  const onRefresh = () => {
    setRefreshing(true);
    fetchStudents();
  };

  // Open edit modal
  const openEditModal = (student) => {
    setSelectedStudent(student);
    setEditData({
      weight: student.weight,
      height: student.height,
      rollNo: student.rollNo,
    });
    setModalVisible(true);
  };

  // PDF Export Functions
  const openPdfModal = () => {
    setSelectedStudentsForPdf({});
    setPdfModalVisible(true);
  };

  const closePdfModal = () => {
    setPdfModalVisible(false);
    setSelectedStudentsForPdf({});
  };

  const handleStudentSelectForPdf = (id) => {
    setSelectedStudentsForPdf(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const selectAllStudents = () => {
    const allSelected = {};
    students.forEach(student => {
      allSelected[student.id] = true;
    });
    setSelectedStudentsForPdf(allSelected);
  };

  const deselectAllStudents = () => {
    setSelectedStudentsForPdf({});
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateString;
    }
  };

  // Generate PDF content
  const generatePdfContent = () => {
    const selectedStudentsList = students.filter(student => selectedStudentsForPdf[student.id]);
    
    if (selectedStudentsList.length === 0) {
      Alert.alert('कृपया विद्यार्थी निवडा', 'PDF साठी किमान एक विद्यार्थी निवडा');
      return;
    }

    let pdfContent = 'विद्यार्थी माहिती तक्ता\n\n';
    pdfContent += 'रोल नं | रजि. नं | विद्यार्थ्याचे नाव | आईचे नाव | जन्मतारीख | इयत्ता | लिंग | वजन | उंची | उपस्थिती\n';
    pdfContent += '━'.repeat(100) + '\n';

    selectedStudentsList.forEach((student, index) => {
      pdfContent += `${student.rollNo || '-'} | `;
      pdfContent += `${student.registerNo} | `;
      pdfContent += `${student.fullName} | `;
      pdfContent += `${student.motherName} | `;
      pdfContent += `${formatDate(student.dob)} | `;
      pdfContent += `${student.currentClass}-${student.division} | `;
      pdfContent += `${student.gender === 'Male' ? 'मुलगा' : student.gender === 'Female' ? 'मुलगी' : student.gender} | `;
      pdfContent += `${student.weight ? student.weight + ' किलो' : '-'} | `;
      pdfContent += `${student.height ? student.height + ' सें.मी.' : '-'} | `;
      pdfContent += `${student.totalPresentDays}\n`;
    });

    pdfContent += '\n\nएकूण विद्यार्थी: ' + selectedStudentsList.length;
    pdfContent += '\nतयार केले: ' + new Date().toLocaleDateString('hi-IN');

    // Share PDF content
    Share.share({
      message: pdfContent,
      title: 'विद्यार्थी माहिती तक्ता',
    }).then(() => {
      closePdfModal();
    }).catch((error) => {
      console.error('Share error:', error);
      Alert.alert('त्रुटी', 'PDF share करताना त्रुटी झाली');
    });
  };

  // Save additional info
  const saveAdditionalInfo = async () => {
    if (!selectedStudent) return;
    
    try {
      const studentId = selectedStudent.id;
      
      // Save additional info (weight, height)
      await set(ref(db, `student-additional-info/${studentId}`), {
        weight: editData.weight,
        height: editData.height,
        lastUpdated: new Date().toISOString(),
      });
      
      // Update roll number in general register
      if (editData.rollNo !== selectedStudent.rollNo) {
        await set(ref(db, `general-register/${studentId}/rollNo`), editData.rollNo);
      }
      
      Alert.alert('सेव्ह झाले!', 'विद्यार्थी माहिती अपडेट झाली');
      closeModal();
      fetchStudents(); // Refresh data
    } catch (error) {
      console.error('Error saving student info:', error);
      Alert.alert('त्रुटी', 'माहिती सेव्ह करताना त्रुटी झाली');
    }
  };

  // Table Header Component
  const TableHeader = () => (
    <View style={styles.headerRow}>
      <Text style={[styles.headerCell, styles.rollNoColumn]}>रोल नं</Text>
      <Text style={[styles.headerCell, styles.registerColumn]}>रजि. नं</Text>
      <Text style={[styles.headerCell, styles.nameColumn]}>विद्यार्थ्याचे नाव</Text>
      <Text style={[styles.headerCell, styles.motherColumn]}>आईचे नाव</Text>
      <Text style={[styles.headerCell, styles.dobColumn]}>जन्मतारीख</Text>
      <Text style={[styles.headerCell, styles.classColumn]}>इयत्ता</Text>
      <Text style={[styles.headerCell, styles.genderColumn]}>लिंग</Text>
      <Text style={[styles.headerCell, styles.weightColumn]}>वजन</Text>
      <Text style={[styles.headerCell, styles.heightColumn]}>उंची</Text>
      <Text style={[styles.headerCell, styles.attendanceColumn]}>उपस्थिती</Text>
    </View>
  );

  // Table Row Component
  const renderTableRow = ({ item, index }) => (
    <TouchableOpacity
      style={[styles.dataRow, index % 2 === 0 ? styles.evenRow : styles.oddRow]}
      onPress={() => openEditModal(item)}
      activeOpacity={0.7}
    >
      <Text style={[styles.dataCell, styles.rollNoColumn]}>
        {item.rollNo || '-'}
      </Text>
      <Text style={[styles.dataCell, styles.registerColumn]}>
        {item.registerNo}
      </Text>
      <Text style={[styles.dataCell, styles.nameColumn]}>
        {item.fullName}
      </Text>
      <Text style={[styles.dataCell, styles.motherColumn]}>
        {item.motherName}
      </Text>
      <Text style={[styles.dataCell, styles.dobColumn]}>
        {formatDate(item.dob)}
      </Text>
      <Text style={[styles.dataCell, styles.classColumn]}>
        {item.currentClass}-{item.division}
      </Text>
      <Text style={[styles.dataCell, styles.genderColumn]}>
        {item.gender === 'Male' ? 'मुलगा' : item.gender === 'Female' ? 'मुलगी' : item.gender}
      </Text>
      <Text style={[styles.dataCell, styles.weightColumn]}>
        {item.weight ? `${item.weight} किलो` : '-'}
      </Text>
      <Text style={[styles.dataCell, styles.heightColumn]}>
        {item.height ? `${item.height} सें.मी.` : '-'}
      </Text>
      <Text style={[styles.dataCell, styles.attendanceColumn, styles.attendanceText]}>
        {item.totalPresentDays}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>विद्यार्थी माहिती लोड होत आहे...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📊 विद्यार्थी माहिती तक्ता</Text>
      
      <Text style={styles.subtitle}>
        एकूण विद्यार्थी: {students.length} | ✏️ संपादित करण्यासाठी row वर टच करा
      </Text>

      <TouchableOpacity
        style={styles.pdfButton}
        onPress={openPdfModal}
        activeOpacity={0.8}
      >
        <Text style={styles.pdfButtonText}>📄 PDF Export</Text>
      </TouchableOpacity>
      
      {students.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>कोणतेही विद्यार्थी सापडले नाहीत</Text>
        </View>
      ) : (
        <ScrollView 
          horizontal={true} 
          showsHorizontalScrollIndicator={false}
          style={styles.tableContainer}
        >
          <View style={styles.table}>
            <TableHeader />
            <FlatList
              data={students}
              keyExtractor={(item) => item.id}
              renderItem={renderTableRow}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
              showsVerticalScrollIndicator={false}
            />
          </View>
        </ScrollView>
      )}

      {/* PDF Selection Modal */}
      <Modal visible={pdfModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>📄 PDF Export - विद्यार्थी निवडा</Text>
            
            <View style={styles.selectionButtons}>
              <TouchableOpacity
                style={styles.selectAllButton}
                onPress={selectAllStudents}
                activeOpacity={0.8}
              >
                <Text style={styles.selectAllButtonText}>✅ सर्व निवडा</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.deselectAllButton}
                onPress={deselectAllStudents}
                activeOpacity={0.8}
              >
                <Text style={styles.deselectAllButtonText}>❌ सर्व काढा</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.studentListContainer}>
              {students.map((student) => (
                <View key={student.id} style={styles.studentSelectRow}>
                  <CheckBox
                    isChecked={!!selectedStudentsForPdf[student.id]}
                    onClick={() => handleStudentSelectForPdf(student.id)}
                    checkedCheckBoxColor="#4caf50"
                    uncheckedCheckBoxColor="#ccc"
                  />
                  <View style={styles.studentSelectInfo}>
                    <Text style={styles.studentSelectName}>{student.fullName}</Text>
                    <Text style={styles.studentSelectDetails}>
                      रोल: {student.rollNo || '-'} | रजि: {student.registerNo} | वर्ग: {student.currentClass}-{student.division}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.pdfModalButtons}>
              <TouchableOpacity
                style={styles.generatePdfButton}
                onPress={generatePdfContent}
                activeOpacity={0.8}
              >
                <Text style={styles.generatePdfButtonText}>📄 PDF तयार करा</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closePdfModal}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>✖️ रद्द करा</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedStudent && (
                <>
                  <Text style={styles.modalTitle}>विद्यार्थी माहिती संपादित करा</Text>
                  
                  <View style={styles.studentSummary}>
                    <Text style={styles.summaryName}>{selectedStudent.fullName}</Text>
                    <Text style={styles.summaryDetails}>
                      रोल नं: {selectedStudent.rollNo || 'नाही'} | रजि. नं: {selectedStudent.registerNo} | वर्ग: {selectedStudent.currentClass}-{selectedStudent.division}
                    </Text>
                  </View>
                  
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>रोल नं:</Text>
                    <TextInput
                      style={styles.textInput}
                      value={editData.rollNo}
                      onChangeText={(text) => setEditData(prev => ({ ...prev, rollNo: text }))}
                      placeholder="उदा: 1, 2, 3..."
                      keyboardType="numeric"
                    />
                  </View>
                  
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>वजन (किलो मध्ये):</Text>
                    <TextInput
                      style={styles.textInput}
                      value={editData.weight}
                      onChangeText={(text) => setEditData(prev => ({ ...prev, weight: text }))}
                      placeholder="उदा: 25.5"
                      keyboardType="numeric"
                    />
                  </View>
                  
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>उंची (सेंटीमीटर मध्ये):</Text>
                    <TextInput
                      style={styles.textInput}
                      value={editData.height}
                      onChangeText={(text) => setEditData(prev => ({ ...prev, height: text }))}
                      placeholder="उदा: 120"
                      keyboardType="numeric"
                    />
                  </View>
                  
                  <View style={styles.currentInfoContainer}>
                    <Text style={styles.currentInfoTitle}>सध्याची माहिती:</Text>
                    <Text style={styles.currentInfoText}>
                      एकूण उपस्थित दिवस: {selectedStudent.totalPresentDays}
                    </Text>
                    <Text style={styles.currentInfoText}>
                      आईचे नाव: {selectedStudent.motherName}
                    </Text>
                    <Text style={styles.currentInfoText}>
                      लिंग: {selectedStudent.gender === 'Male' ? 'मुलगा' : selectedStudent.gender === 'Female' ? 'मुलगी' : selectedStudent.gender}
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveAdditionalInfo}
                activeOpacity={0.8}
              >
                <Text style={styles.saveButtonText}>💾 सेव्ह करा</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeModal}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>✖️ रद्द करा</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2e7d32',
    textAlign: 'center',
    marginBottom: 8,
    backgroundColor: '#e8f5e8',
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4caf50',
    elevation: 3,
    shadowColor: '#4caf50',
  },
  subtitle: {
    fontSize: 14,
    color: '#1976d2',
    textAlign: 'center',
    marginBottom: 15,
    fontWeight: 'bold',
    backgroundColor: '#e3f2fd',
    padding: 8,
    borderRadius: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#e74c3c',
    fontWeight: 'bold',
  },
  tableContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  table: {
    minWidth: 1000, // Increased width for DOB column
  },
  // Special Styles
  attendanceText: {
    color: '#2e7d32',
    fontWeight: 'bold',
    backgroundColor: '#c8e6c9',
    borderRadius: 4,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  // Header Styles
  headerRow: {
    flexDirection: 'row',
    backgroundColor: '#1976d2',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#0d47a1',
  },
  headerCell: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  // Data Row Styles
  dataRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  evenRow: {
    backgroundColor: '#f8f9fa',
  },
  oddRow: {
    backgroundColor: '#ffffff',
  },
  dataCell: {
    fontSize: 12,
    color: '#37474f',
    textAlign: 'center',
    paddingHorizontal: 4,
    paddingVertical: 2,
    fontWeight: '500',
  },
  // Column Width Styles
  rollNoColumn: {
    width: 60,
  },
  registerColumn: {
    width: 70,
  },
  nameColumn: {
    width: 150,
    textAlign: 'left',
    paddingLeft: 8,
  },
  motherColumn: {
    width: 120,
    textAlign: 'left',
    paddingLeft: 8,
  },
  dobColumn: {
    width: 100,
  },
  classColumn: {
    width: 70,
  },
  genderColumn: {
    width: 70,
  },
  weightColumn: {
    width: 80,
  },
  heightColumn: {
    width: 80,
  },
  attendanceColumn: {
    width: 80,
  },
  pdfButton: {
    backgroundColor: '#ff9800',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#ff9800',
  },
  pdfButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // PDF Modal Styles
  selectionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  selectAllButton: {
    backgroundColor: '#4caf50',
    padding: 10,
    borderRadius: 8,
    flex: 1,
    marginRight: 8,
  },
  selectAllButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  deselectAllButton: {
    backgroundColor: '#f44336',
    padding: 10,
    borderRadius: 8,
    flex: 1,
    marginLeft: 8,
  },
  deselectAllButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  studentListContainer: {
    maxHeight: 400,
    marginBottom: 15,
  },
  studentSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  studentSelectInfo: {
    marginLeft: 12,
    flex: 1,
  },
  studentSelectName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2e7d32',
  },
  studentSelectDetails: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  pdfModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  generatePdfButton: {
    backgroundColor: '#ff9800',
    padding: 12,
    borderRadius: 10,
    flex: 1,
    marginRight: 8,
    elevation: 2,
    shadowColor: '#ff9800',
  },
  generatePdfButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  // Modal Styles
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: '90%',
    maxHeight: '85%',
    padding: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1976d2',
    textAlign: 'center',
    marginBottom: 15,
    backgroundColor: '#e3f2fd',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2196f3',
  },
  studentSummary: {
    backgroundColor: '#f3e5f5',
    padding: 12,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#9c27b0',
  },
  summaryName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7b1fa2',
    textAlign: 'center',
  },
  summaryDetails: {
    fontSize: 14,
    color: '#8e24aa',
    textAlign: 'center',
    marginTop: 4,
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#37474f',
    marginBottom: 5,
  },
  textInput: {
    borderWidth: 2,
    borderColor: '#2196f3',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
    color: '#333',
  },
  currentInfoContainer: {
    backgroundColor: '#e8f5e8',
    padding: 12,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#4caf50',
  },
  currentInfoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 8,
    textAlign: 'center',
  },
  currentInfoText: {
    fontSize: 14,
    color: '#388e3c',
    marginBottom: 4,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  saveButton: {
    backgroundColor: '#4caf50',
    padding: 12,
    borderRadius: 10,
    flex: 1,
    marginRight: 8,
    elevation: 2,
    shadowColor: '#4caf50',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#f44336',
    padding: 12,
    borderRadius: 10,
    flex: 1,
    marginLeft: 8,
    elevation: 2,
    shadowColor: '#f44336',
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});