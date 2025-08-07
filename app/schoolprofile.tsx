import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase, ref, get, set } from 'firebase/database';
import { app } from '../firebase';

const yesNoFields = [
  { label: "गेट आहे का?", field: "gate" },
  { label: "मुख्याध्यापक कक्ष आहे का?", field: "hmRoom" },
  { label: "स्टाफ रूम आहे का?", field: "staffRoom" },
  { label: "मुले शौचालय आहे का?", field: "toiletBoys" },
  { label: "मुली शौचालय आहे का?", field: "toiletGirls" },
  { label: "शिक्षक शौचालय आहे का?", field: "toiletTeacher" },
  { label: "CWSN शौचालय आहे का?", field: "toiletCwsn" },
  { label: "खेळाचे मैदान आहे का?", field: "playground" },
  { label: "ग्रंथालय आहे का?", field: "library" },
  { label: "संगणक आहेत का?", field: "computer" },
  { label: "टॅब आहेत का?", field: "tab" }
];

const SchoolProfile = () => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({
    schoolName: '', udiseNo: '', address: '', phone: '',
    principalName: '', principalMobile: '',
    clusterName: '', beat: '', taluka: '', district: '', pincode: '', establishmentYear: '',
    locality: '', teacherCount: '', studentCount: '',
    std1: '', std2: '', std3: '', std4: '', std5: '', std6: '', std7: '', std8: '', std9: '', std10: '',
    cwsnCount: '', academicStart: '', academicEnd: '',
    gate: 'नाही', hmRoom: 'नाही', staffRoom: 'नाही',
    toiletBoys: 'नाही', toiletBoysCount: '', toiletGirls: 'नाही', toiletGirlsCount: '',
    toiletTeacher: 'नाही', toiletTeacherCount: '', toiletCwsn: 'नाही', toiletCwsnCount: '',
    playground: 'नाही', playgroundArea: '', library: 'नाही',
    booksTotal: '', booksStudent: '', booksTeacher: '',
    computer: 'नाही', computerCount: '', tab: 'नाही', tabCount: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const udiseNo = await AsyncStorage.getItem('loggedHeadmasterUdise');
        if (!udiseNo) {
          Alert.alert('त्रुटी', 'कृपया लॉगिन करा');
          setLoading(false);
          return;
        }
        const db = getDatabase(app);
        const schoolRef = ref(db, `schools/${udiseNo}`);
        const schoolSnapshot = await get(schoolRef);

        if (schoolSnapshot.exists()) {
          const schoolData = schoolSnapshot.val();
          setProfile(prev => ({
            ...prev,
            ...schoolData
          }));
        } else {
          Alert.alert('माहिती', 'शाळेची माहिती आढळली नाही');
        }
      } catch (error) {
        console.error('Error fetching school profile:', error);
        Alert.alert('त्रुटी', 'डेटा लोड करताना समस्या आली');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleChange = (field: string, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      const udiseNo = await AsyncStorage.getItem('loggedHeadmasterUdise');
      if (!udiseNo) {
        Alert.alert('त्रुटी', 'कृपया लॉगिन करा');
        return;
      }
      const db = getDatabase(app);
      const schoolRef = ref(db, `schools/${udiseNo}`);
      await set(schoolRef, {
        ...profile,
        udiseNo,
      });
      Alert.alert('✅ यशस्वी', 'शाळेची माहिती जतन झाली');
    } catch (error) {
      console.error('Error saving school profile:', error);
      Alert.alert('त्रुटी', 'माहिती जतन होऊ शकली नाही');
    }
  };

  const renderInput = (label: string, field: string, numeric = false) => (
    <View style={styles.fieldBox} key={field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={profile[field as keyof typeof profile]}
        onChangeText={text => handleChange(field, text)}
        keyboardType={numeric ? 'numeric' : 'default'}
        placeholder={`${label} भरा`}
      />
    </View>
  );

  const renderDropdown = (label: string, field: string) => (
    <View style={styles.fieldBox} key={field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.radioRow}>
        {['हो', 'नाही'].map(val => (
          <TouchableOpacity
            key={field + val}
            style={[
              styles.radioButton,
              profile[field as keyof typeof profile] === val && styles.radioButtonActive
            ]}
            onPress={() => handleChange(field, val)}
          >
            <Text style={[
              styles.radioText,
              profile[field as keyof typeof profile] === val && styles.radioTextActive
            ]}>
              {val}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>माहिती लोड करत आहे...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>🏫 शाळेची माहिती फॉर्म</Text>
      {renderInput('शाळेचे नाव', 'schoolName')}
      {renderInput('UDISE No.', 'udiseNo')}
      {renderInput('पत्ता', 'address')}
      {renderInput('फोन नंबर', 'phone')}
      {renderInput('मुख्याध्यापक नाव', 'principalName')}
      {renderInput('मुख्याध्यापक मोबाइल', 'principalMobile')}
      {renderInput('क्लस्टरचे नाव', 'clusterName')}
      {renderInput('बीट', 'beat')}
      {renderInput('तालुका', 'taluka')}
      {renderInput('जिल्हा', 'district')}
      {renderInput('पिनकोड', 'pincode')}
      {renderInput('स्थापना वर्ष', 'establishmentYear')}
      {renderInput('लोकॅलिटी', 'locality')}
      {renderInput('शिक्षक संख्या', 'teacherCount', true)}
      {renderInput('विद्यार्थी संख्या', 'studentCount', true)}
      {renderInput('इ. १', 'std1', true)}
      {renderInput('इ. २', 'std2', true)}
      {renderInput('इ. ३', 'std3', true)}
      {renderInput('इ. ४', 'std4', true)}
      {renderInput('इ. ५', 'std5', true)}
      {renderInput('इ. ६', 'std6', true)}
      {renderInput('इ. ७', 'std7', true)}
      {renderInput('इ. ८', 'std8', true)}
      {renderInput('इ. ९', 'std9', true)}
      {renderInput('इ. १०', 'std10', true)}
      {renderInput('CWSN विद्यार्थी संख्या', 'cwsnCount', true)}
      {renderInput('शैक्षणिक सत्र सुरू', 'academicStart')}
      {renderInput('शैक्षणिक सत्र समाप्त', 'academicEnd')}
      {yesNoFields.map(f => renderDropdown(f.label, f.field))}
      {renderInput('मुले शौचालय संख्या', 'toiletBoysCount', true)}
      {renderInput('मुली शौचालय संख्या', 'toiletGirlsCount', true)}
      {renderInput('शिक्षक शौचालय संख्या', 'toiletTeacherCount', true)}
      {renderInput('CWSN शौचालय संख्या', 'toiletCwsnCount', true)}
      {renderInput('खेळाचे मैदान क्षेत्रफळ', 'playgroundArea')}
      {renderInput('एकूण पुस्तके', 'booksTotal', true)}
      {renderInput('विद्यार्थ्यांसाठी पुस्तके', 'booksStudent', true)}
      {renderInput('शिक्षकांसाठी पुस्तके', 'booksTeacher', true)}
      {renderInput('संगणक संख्या', 'computerCount', true)}
      {renderInput('टॅब संख्या', 'tabCount', true)}

      <TouchableOpacity style={styles.button} onPress={handleSave}>
        <Text style={styles.buttonText}>💾 जतन करा</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 16, color: '#666' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#1e3a8a' },
  fieldBox: { marginBottom: 15 },
  label: { fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#d1d5db', padding: 12, borderRadius: 8, backgroundColor: '#fff', fontSize: 16 },
  button: { backgroundColor: '#2563eb', padding: 16, borderRadius: 10, alignItems: 'center', marginVertical: 20, elevation: 3 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  radioRow: { flexDirection: 'row', gap: 10 },
  radioButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#fff' },
  radioButtonActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  radioText: { color: '#6b7280', fontWeight: '500' },
  radioTextActive: { color: '#fff' }
});

export default SchoolProfile;