import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  FlatList,
  Image,
  Alert,
  SafeAreaView,
  Dimensions
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { ref, set, onValue, remove } from 'firebase/database';
import { rtdb } from '@/firebase';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width } = Dimensions.get('window');

interface Student {
  registerNo: string;
  fullName: string;
  fatherName: string;
  motherName: string;
  gender: string;
  dob: string;
  dobWords: string;
  aadharNo: string;
  studentId: string;
  nationality: string;
  motherTongue: string;
  religion: string;
  caste: string;
  category: string;
  previousSchool: string;
  udiseNo: string;
  admissionDate: string;
  currentClass: string;
  division: string;
  motherMobile: string;
  fatherMobile: string;
  photoUri: string;
}

// Helper function to calculate promoted class
const getPromotedClass = (student: Student): string => {
  if (!student.admissionDate || !student.currentClass) return student.currentClass;
  const admissionYear = parseInt(student.admissionDate.split('-')[0]);
  const currentYear = new Date().getFullYear();
  let promotedClass = parseInt(student.currentClass) + (currentYear - admissionYear);

  // Promotion should only happen after June (new academic year)
  const now = new Date();
  if (now.getMonth() + 1 < 6) {
    // Before June, don't promote for current year
    promotedClass -= 1;
  }
  if (promotedClass < 1) promotedClass = 1;
  if (promotedClass > 10) promotedClass = 10;
  return promotedClass.toString();
};

export default function GeneralRegister() {
  const [form, setForm] = useState<Student>({
    registerNo: '',
    fullName: '',
    fatherName: '',
    motherName: '',
    gender: 'Male',
    dob: '',
    dobWords: '',
    aadharNo: '',
    studentId: '',
    nationality: 'Indian',
    motherTongue: 'मराठी',
    religion: 'हिंदू',
    caste: '',
    category: 'Gen',
    previousSchool: '',
    udiseNo: '',
    admissionDate: '',
    currentClass: '1',
    division: 'अ',
    motherMobile: '',
    fatherMobile: '',
    photoUri: '',
  });

  const [students, setStudents] = useState<Student[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateField, setDateField] = useState<'dob' | 'admissionDate' | null>(null);
  const [showStudentsList, setShowStudentsList] = useState(false);
  const [editingRegisterNo, setEditingRegisterNo] = useState<string | null>(null);

  useEffect(() => {
    const studentsRef = ref(rtdb, 'general-register');
    onValue(studentsRef, snapshot => {
      const data = snapshot.val();
      if (data) {
        const list = Object.values(data) as Student[];
        setStudents(list);
      } else {
        setStudents([]);
      }
    });
  }, []);

  const handleInputChange = (key: keyof Student, value: string) => {
    setForm({ ...form, [key]: value });
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate && dateField) {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const dobWords = selectedDate.toLocaleDateString('mr-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      if (dateField === 'dob') {
        setForm({ ...form, [dateField]: dateStr, dobWords: dobWords });
      } else {
        setForm({ ...form, [dateField]: dateStr });
      }
    }
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Camera roll permission is needed!');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ 
      allowsEditing: true, 
      quality: 0.7,
      aspect: [1, 1]
    });
    if (!result.canceled) {
      setForm({ ...form, photoUri: result.assets[0].uri });
    }
  };

  // एडिट मोड सेट करा
  const handleEditStudent = (student: Student) => {
    setForm(student);
    setEditingRegisterNo(student.registerNo);
    setShowStudentsList(false);
  };

  // डिलीट फंक्शन
  const handleDeleteStudent = (student: Student) => {
    Alert.alert(
      'Confirm Delete',
      `खरंच विद्यार्थी ${student.fullName} (Reg: ${student.registerNo}) डिलीट करायचा आहे का?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => {
            const studentRef = ref(rtdb, 'general-register/' + student.registerNo);
            remove(studentRef)
              .then(() => {
                Alert.alert('Deleted', 'विद्यार्थी यशस्वीरित्या काढण्यात आला.');
                if (editingRegisterNo === student.registerNo) {
                  setForm({
                    registerNo: '',
                    fullName: '',
                    fatherName: '',
                    motherName: '',
                    gender: 'Male',
                    dob: '',
                    dobWords: '',
                    aadharNo: '',
                    studentId: '',
                    nationality: 'Indian',
                    motherTongue: 'मराठी',
                    religion: 'हिंदू',
                    caste: '',
                    category: 'Gen',
                    previousSchool: '',
                    udiseNo: '',
                    admissionDate: '',
                    currentClass: '1',
                    division: 'अ',
                    motherMobile: '',
                    fatherMobile: '',
                    photoUri: '',
                  });
                  setEditingRegisterNo(null);
                }
              })
              .catch((error) => {
                console.error('Delete error:', error);
                Alert.alert('Error', 'डिलीट करताना समस्या आली.');
              });
        }},
      ]
    );
  };

  const saveStudent = () => {
    if (!form.registerNo || !form.fullName || !form.aadharNo || !form.studentId || !form.motherMobile) {
      Alert.alert('Error', 'कृपया सर्व आवश्यक माहिती भरा.');
      return;
    }
    if (form.aadharNo.length !== 12) {
      Alert.alert('Error', 'आधार क्रमांक 12 अंकी हवा.');
      return;
    }
    if (form.motherMobile.length !== 10) {
      Alert.alert('Error', 'आईचा मोबाईल 10 अंकी हवा.');
      return;
    }

    // एडिट मोडमध्ये registerNo duplicate चेक करू नका (registerNo बदलता येणार नाही)
    if (!editingRegisterNo) {
      const duplicateRegNo = students.find(s => s.registerNo === form.registerNo);
      if (duplicateRegNo) {
        Alert.alert('Error', 'हा जनरल रजिस्टर क्रमांक आधीच वापरला आहे.');
        return;
      }
      const duplicateStudentId = students.find(s => s.studentId === form.studentId);
      if (duplicateStudentId) {
        Alert.alert('Error', 'हा विद्यार्थी ID आधीच नोंदवला आहे.');
        return;
      }
    }

    const studentRef = ref(rtdb, 'general-register/' + form.registerNo);
    set(studentRef, form)
      .then(() => {
        Alert.alert('Success', editingRegisterNo ? 'विद्यार्थी अपडेट झाला.' : 'विद्यार्थी यशस्वीरीत्या जतन झाला.');
        setForm({
          registerNo: '',
          fullName: '',
          fatherName: '',
          motherName: '',
          gender: 'Male',
          dob: '',
          dobWords: '',
          aadharNo: '',
          studentId: '',
          nationality: 'Indian',
          motherTongue: 'मराठी',
          religion: 'हिंदू',
          caste: '',
          category: 'Gen',
          previousSchool: '',
          udiseNo: '',
          admissionDate: '',
          currentClass: '1',
          division: 'अ',
          motherMobile: '',
          fatherMobile: '',
          photoUri: '',
        });
        setEditingRegisterNo(null);
      })
      .catch((error) => {
        console.error('Save error:', error);
        Alert.alert('Error', 'सेव करताना समस्या आली.');
      });
  };

  // यादीमध्ये edit व delete बटन
  const renderStudentRow = ({ item, index }: { item: Student; index: number }) => (
    <View style={[styles.tableRow, { backgroundColor: index % 2 === 0 ? '#f8f9fa' : '#ffffff' }]}>
      <Text style={styles.cell}>{item.registerNo}</Text>
      <Text style={styles.cell}>{item.fullName}</Text>
      <Text style={styles.cell}>{getPromotedClass(item)}</Text>
      <Text style={styles.cell}>{item.division}</Text>
      <TouchableOpacity onPress={() => handleEditStudent(item)} style={styles.actionBtn}>
        <Icon name="edit" size={20} color="#2563eb" />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => handleDeleteStudent(item)} style={styles.actionBtn}>
        <Icon name="delete" size={20} color="#dc2626" />
      </TouchableOpacity>
    </View>
  );

  const renderFormContent = () => (
    <View style={styles.formContainer}>
      {/* Header */}
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.header}>
        <Icon name="school" size={30} color="#fff" />
        <Text style={styles.heading}>General Register</Text>
        <Text style={styles.subTitle}>विद्यार्थी नोंदणी फॉर्म</Text>
      </LinearGradient>

      {/* Personal Information Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Icon name="person" size={20} color="#667eea" /> वैयक्तिक माहिती
        </Text>
        
        <View style={styles.inputContainer}>
          <Icon name="assignment" size={20} color="#667eea" style={styles.inputIcon} />
          <TextInput
            placeholder="जनरल रजि. क्र.*"
            style={styles.input}
            value={form.registerNo}
            onChangeText={text => handleInputChange('registerNo', text)}
            placeholderTextColor="#999"
            editable={editingRegisterNo ? false : true}
          />
        </View>

        <View style={styles.inputContainer}>
          <Icon name="person" size={20} color="#667eea" style={styles.inputIcon} />
          <TextInput
            placeholder="विद्यार्थ्याचे पूर्ण नाव*"
            style={styles.input}
            value={form.fullName}
            onChangeText={text => handleInputChange('fullName', text)}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Icon name="person" size={20} color="#667eea" style={styles.inputIcon} />
          <TextInput
            placeholder="वडिलांचे नाव"
            style={styles.input}
            value={form.fatherName}
            onChangeText={text => handleInputChange('fatherName', text)}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Icon name="person" size={20} color="#667eea" style={styles.inputIcon} />
          <TextInput
            placeholder="आईचे नाव"
            style={styles.input}
            value={form.motherName}
            onChangeText={text => handleInputChange('motherName', text)}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.pickerContainer}>
          <Icon name="wc" size={20} color="#667eea" style={styles.inputIcon} />
          <View style={styles.pickerWrapper}>
            <Text style={styles.pickerLabel}>लिंग</Text>
            <Picker
              selectedValue={form.gender}
              onValueChange={value => handleInputChange('gender', value)}
              style={styles.picker}
            >
              <Picker.Item label="पुरुष" value="Male" />
              <Picker.Item label="स्त्री" value="Female" />
              <Picker.Item label="इतर" value="Trans" />
            </Picker>
          </View>
        </View>

        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => {
            setDateField('dob');
            setShowDatePicker(true);
          }}
        >
          <Icon name="event" size={20} color="#667eea" style={styles.inputIcon} />
          <Text style={styles.dateButtonText}>
            {form.dob ? form.dob : 'जन्मतारीख निवडा*'}
          </Text>
        </TouchableOpacity>

        <View style={styles.inputContainer}>
          <Icon name="credit-card" size={20} color="#667eea" style={styles.inputIcon} />
          <TextInput
            placeholder="आधार क्रमांक (12 अंक)*"
            style={styles.input}
            value={form.aadharNo}
            onChangeText={text => handleInputChange('aadharNo', text)}
            keyboardType="numeric"
            maxLength={12}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Icon name="badge" size={20} color="#667eea" style={styles.inputIcon} />
          <TextInput
            placeholder="विद्यार्थी ओळखपत्र क्र.*"
            style={styles.input}
            value={form.studentId}
            onChangeText={text => handleInputChange('studentId', text)}
            placeholderTextColor="#999"
          />
        </View>
      </View>

      {/* Religious & Social Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Icon name="account-balance" size={20} color="#764ba2" /> धार्मिक आणि सामाजिक माहिती
        </Text>

        <View style={styles.pickerContainer}>
          <Icon name="account-balance" size={20} color="#764ba2" style={styles.inputIcon} />
          <View style={styles.pickerWrapper}>
            <Text style={styles.pickerLabel}>धर्म</Text>
            <Picker
              selectedValue={form.religion}
              onValueChange={value => handleInputChange('religion', value)}
              style={styles.picker}
            >
              <Picker.Item label="हिंदू" value="हिंदू" />
              <Picker.Item label="मुस्लिम" value="मुस्लिम" />
              <Picker.Item label="ख्रिश्चन" value="ख्रिश्चन" />
              <Picker.Item label="बौद्ध" value="बौद्ध" />
              <Picker.Item label="शीख" value="शीख" />
              <Picker.Item label="जैन" value="जैन" />
              <Picker.Item label="पारसी" value="पारसी" />
            </Picker>
          </View>
        </View>

        <View style={styles.inputContainer}>
          <Icon name="group" size={20} color="#764ba2" style={styles.inputIcon} />
          <TextInput
            placeholder="जात"
            style={styles.input}
            value={form.caste}
            onChangeText={text => handleInputChange('caste', text)}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.pickerContainer}>
          <Icon name="category" size={20} color="#764ba2" style={styles.inputIcon} />
          <View style={styles.pickerWrapper}>
            <Text style={styles.pickerLabel}>जात संवर्ग</Text>
            <Picker
              selectedValue={form.category}
              onValueChange={value => handleInputChange('category', value)}
              style={styles.picker}
            >
              <Picker.Item label="Gen" value="Gen" />
              <Picker.Item label="SC" value="SC" />
              <Picker.Item label="ST" value="ST" />
              <Picker.Item label="OBC" value="OBC" />
              <Picker.Item label="VJ-A" value="VJ-A" />
              <Picker.Item label="NT-B" value="NT-B" />
              <Picker.Item label="NT-C" value="NT-C" />
              <Picker.Item label="NT-D" value="NT-D" />
              <Picker.Item label="SBC" value="SBC" />
            </Picker>
          </View>
        </View>
      </View>

      {/* Academic Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Icon name="school" size={20} color="#f093fb" /> शैक्षणिक माहिती
        </Text>

        <View style={styles.inputContainer}>
          <Icon name="school" size={20} color="#f093fb" style={styles.inputIcon} />
          <TextInput
            placeholder="कोणत्या शाळेतून आला"
            style={styles.input}
            value={form.previousSchool}
            onChangeText={text => handleInputChange('previousSchool', text)}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Icon name="confirmation-number" size={20} color="#f093fb" style={styles.inputIcon} />
          <TextInput
            placeholder="त्या शाळेचा UDISE No."
            style={styles.input}
            keyboardType="numeric"
            value={form.udiseNo}
            onChangeText={text => handleInputChange('udiseNo', text)}
            placeholderTextColor="#999"
          />
        </View>

        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => {
            setDateField('admissionDate');
            setShowDatePicker(true);
          }}
        >
          <Icon name="event" size={20} color="#f093fb" style={styles.inputIcon} />
          <Text style={styles.dateButtonText}>
            {form.admissionDate ? form.admissionDate : 'दाखल तारीख निवडा'}
          </Text>
        </TouchableOpacity>

        <View style={styles.pickerContainer}>
          <Icon name="class" size={20} color="#f093fb" style={styles.inputIcon} />
          <View style={styles.pickerWrapper}>
            <Text style={styles.pickerLabel}>कोणत्या इयत्तेत?</Text>
            <Picker
              selectedValue={form.currentClass}
              onValueChange={value => handleInputChange('currentClass', value)}
              style={styles.picker}
            >
              {Array.from({ length: 10 }, (_, i) => (
                <Picker.Item key={i + 1} label={`${i + 1}`} value={`${i + 1}`} />
              ))}
            </Picker>
          </View>
        </View>

        <View style={styles.pickerContainer}>
          <Icon name="group-work" size={20} color="#f093fb" style={styles.inputIcon} />
          <View style={styles.pickerWrapper}>
            <Text style={styles.pickerLabel}>कोणत्या तुकडीत?</Text>
            <Picker
              selectedValue={form.division}
              onValueChange={value => handleInputChange('division', value)}
              style={styles.picker}
            >
              <Picker.Item label="अ" value="अ" />
              <Picker.Item label="ब" value="ब" />
              <Picker.Item label="क" value="क" />
              <Picker.Item label="ड" value="ड" />
              <Picker.Item label="ई" value="ई" />
              <Picker.Item label="फ" value="फ" />
            </Picker>
          </View>
        </View>
      </View>

      {/* Contact Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Icon name="phone" size={20} color="#4facfe" /> संपर्क माहिती
        </Text>

        <View style={styles.inputContainer}>
          <Icon name="phone" size={20} color="#4facfe" style={styles.inputIcon} />
          <TextInput
            placeholder="आईचा मोबाईल (10 अंक)*"
            style={styles.input}
            keyboardType="numeric"
            maxLength={10}
            value={form.motherMobile}
            onChangeText={text => handleInputChange('motherMobile', text)}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputContainer}>
          <Icon name="phone" size={20} color="#4facfe" style={styles.inputIcon} />
          <TextInput
            placeholder="वडिलांचा मोबाईल"
            style={styles.input}
            keyboardType="numeric"
            maxLength={10}
            value={form.fatherMobile}
            onChangeText={text => handleInputChange('fatherMobile', text)}
            placeholderTextColor="#999"
          />
        </View>
      </View>

      {/* Photo Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          <Icon name="photo-camera" size={20} color="#00d2ff" /> विद्यार्थ्याचा फोटो
        </Text>

        <TouchableOpacity onPress={pickImage} style={styles.photoButton}>
          <LinearGradient colors={['#00d2ff', '#3a7bd5']} style={styles.photoButtonGradient}>
            <Icon name="photo-camera" size={24} color="#fff" />
            <Text style={styles.photoButtonText}>फोटो निवडा</Text>
          </LinearGradient>
        </TouchableOpacity>

        {form.photoUri ? (
          <View style={styles.photoContainer}>
            <Image source={{ uri: form.photoUri }} style={styles.studentPhoto} />
          </View>
        ) : null}
      </View>

      {/* Save Button */}
      <TouchableOpacity onPress={saveStudent} style={styles.saveButton}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.saveButtonGradient}>
          <Icon name="save" size={24} color="#fff" />
          <Text style={styles.saveButtonText}>
            {editingRegisterNo ? 'विद्यार्थी अपडेट करा' : 'विद्यार्थी जतन करा'}
          </Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Show Students List Button */}
      <TouchableOpacity 
        onPress={() => setShowStudentsList(!showStudentsList)} 
        style={styles.toggleButton}
      >
        <LinearGradient colors={['#f093fb', '#f5576c']} style={styles.toggleButtonGradient}>
          <Icon name={showStudentsList ? "visibility-off" : "visibility"} size={20} color="#fff" />
          <Text style={styles.toggleButtonText}>
            {showStudentsList ? 'विद्यार्थी यादी लपवा' : 'नोंदवलेले विद्यार्थी पहा'}
          </Text>
        </LinearGradient>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={new Date()}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}
    </View>
  );

  if (showStudentsList) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.header}>
          <TouchableOpacity 
            onPress={() => setShowStudentsList(false)}
            style={styles.backButton}
          >
            <Icon name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.heading}>नोंदवलेले विद्यार्थी</Text>
          <Text style={styles.subTitle}>एकूण: {students.length}</Text>
        </LinearGradient>

        <View style={styles.tableHeader}>
          <Text style={styles.headerCell}>Reg.No</Text>
          <Text style={styles.headerCell}>Name</Text>
          <Text style={styles.headerCell}>Class</Text>
          <Text style={styles.headerCell}>Div</Text>
          <Text style={[styles.headerCell, { flex: 0.5 }]}>Edit</Text>
          <Text style={[styles.headerCell, { flex: 0.5 }]}>Del</Text>
        </View>

        <FlatList
          data={students}
          renderItem={renderStudentRow}
          keyExtractor={item => item.registerNo}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        {renderFormContent()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  scrollContainer: {
    flexGrow: 1,
  },
  formContainer: {
    padding: 16,
  },
  header: {
    padding: 20,
    alignItems: 'center',
    borderRadius: 15,
    marginBottom: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 10,
  },
  subTitle: {
    fontSize: 16,
    color: '#e8eaf6',
    marginTop: 5,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginVertical: 8,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    padding: 15,
    fontSize: 16,
    color: '#333',
  },
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginVertical: 8,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  pickerWrapper: {
    flex: 1,
  },
  pickerLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  picker: {
    flex: 1,
    height: 50,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginVertical: 8,
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  dateButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  photoButton: {
    marginVertical: 10,
    borderRadius: 12,
    elevation: 3,
  },
  photoButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 12,
  },
  photoButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  photoContainer: {
    alignItems: 'center',
    marginTop: 15,
  },
  studentPhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#00d2ff',
  },
  saveButton: {
    marginVertical: 20,
    borderRadius: 12,
    elevation: 5,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  toggleButton: {
    marginBottom: 20,
    borderRadius: 12,
    elevation: 3,
  },
  toggleButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
  },
  toggleButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: 20,
    padding: 5,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#667eea',
    padding: 15,
    marginHorizontal: 16,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  headerCell: {
    flex: 1,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#fff',
    fontSize: 16,
  },
  tableRow: {
    flexDirection: 'row',
    padding: 15,
    marginHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center',
  },
  cell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    color: '#333',
  },
  listContainer: {
    paddingBottom: 20,
  },
  actionBtn: {
    flex: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
});