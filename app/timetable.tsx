// ✅ app/calendar.tsx - Full Calendar View with Birthday + Holiday Tab + Firebase Note + Add Holiday

import React, { useEffect, useState } from 'react';

import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, Platform, FlatList } from 'react-native';

import DateTimePicker from '@react-native-community/datetimepicker';

import { getDatabase, ref, set, onValue } from 'firebase/database';

import { app } from '../firebase';



const CalendarScreen = () => {

  const [selectedDate, setSelectedDate] = useState(new Date());

  const [showPicker, setShowPicker] = useState(false);

  const [note, setNote] = useState('');

  const [birthdays, setBirthdays] = useState([]);

  const [holidayList, setHolidayList] = useState([]);



  const db = getDatabase(app);



  useEffect(() => {

    const studentsRef = ref(db, 'students');

    onValue(studentsRef, (snapshot) => {

      const allStudents = snapshot.val();

      const today = formatDDMM(new Date());

      const bdays = [];

      for (const key in allStudents) {

        const student = allStudents[key];

        if (student.dob && formatDDMM(new Date(student.dob)) === today) {

          bdays.push(student.name);

        }

      }

      setBirthdays(bdays);

    });



    const holidaysRef = ref(db, 'calendar/notes');

    onValue(holidaysRef, (snapshot) => {

      const notes = snapshot.val();

      const list = [];

      for (const key in notes) {

        if (notes[key].holiday === true) {

          list.push({ date: key, name: notes[key].note || 'सुट्टी' });

        }

      }

      setHolidayList(list);

    });

  }, []);



  const formatDate = (date: Date) => {

    return date.toISOString().split('T')[0];

  };



  const formatDDMM = (date: Date) => {

    const d = new Date(date);

    const day = ('0' + d.getDate()).slice(-2);

    const month = ('0' + (d.getMonth() + 1)).slice(-2);

    return `${day}/${month}`;

  };



  const onChange = (event: any, date?: Date) => {

    setShowPicker(Platform.OS === 'ios');

    if (date) {

      setSelectedDate(date);

    }

  };



  const saveNote = async () => {

    const formatted = formatDate(selectedDate);

    try {

      await set(ref(db, `calendar/notes/${formatted}`), {

        note,

        holiday: false

      });

      Alert.alert('✅ सेव्ह झाले', 'अभ्यास नोंदवला गेला');

      setNote('');

    } catch (err) {

      Alert.alert('त्रुटी', 'डेटा सेव्ह होऊ शकला नाही');

    }

  };



  const addHoliday = async () => {

    const formatted = formatDate(selectedDate);

    try {

      await set(ref(db, `calendar/notes/${formatted}`), {

        note: note || 'सुट्टी',

        holiday: true

      });

      Alert.alert('✅ सेव्ह झाले', 'सुट्टी जतन झाली');

      setNote('');

    } catch (err) {

      Alert.alert('त्रुटी', 'सुट्टी सेव्ह करण्यात अडचण');

    }

  };



  return (

    <View style={styles.container}>

      <Text style={styles.title}>📅 शालेय अभ्यास व सूचना</Text>



      <TouchableOpacity onPress={() => setShowPicker(true)} style={styles.datePickerBox}>

        <Text style={styles.dateText}>📆 निवडलेली तारीख: {formatDate(selectedDate)}</Text>

      </TouchableOpacity>



      {showPicker && (

        <DateTimePicker

          value={selectedDate}

          mode="date"

          display="default"

          onChange={onChange}

        />

      )}



      {birthdays.length > 0 && (

        <View style={styles.birthdayBox}>

          <Text style={styles.birthdayTitle}>🎂 आज वाढदिवस:</Text>

          <FlatList

            data={birthdays}

            keyExtractor={(item, index) => index.toString()}

            renderItem={({ item }) => <Text style={styles.birthdayName}>🎉 {item}</Text>}

          />

        </View>

      )}



      <TextInput

        style={styles.input}

        placeholder="त्या दिवशी शिकवलेला अभ्यास / सूचना"

        value={note}

        onChangeText={setNote}

        multiline

      />



      <TouchableOpacity style={styles.saveButton} onPress={saveNote}>

        <Text style={styles.saveButtonText}>💾 अभ्यास/सूचना सेव्ह</Text>

      </TouchableOpacity>



      <TouchableOpacity style={[styles.saveButton, { backgroundColor: '#f97316', marginTop: 12 }]} onPress={addHoliday}>

        <Text style={styles.saveButtonText}>🏖️ सुट्टी जोडा</Text>

      </TouchableOpacity>



      <View style={styles.holidaySection}>

        <Text style={styles.birthdayTitle}>📌 सुट्ट्यांची यादी</Text>

        <FlatList

          data={holidayList}

          keyExtractor={(item, index) => index.toString()}

          renderItem={({ item }) => (

            <Text style={styles.birthdayName}>📅 {item.date} - {item.name}</Text>

          )}

        />

      </View>

    </View>

  );

};



const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#f0fdf4',

    padding: 20,

  },

  title: {

    fontSize: 22,

    fontWeight: 'bold',

    textAlign: 'center',

    color: '#047857',

    marginBottom: 20,

  },

  datePickerBox: {

    backgroundColor: '#e0f2fe',

    padding: 12,

    borderRadius: 10,

    marginBottom: 12,

  },

  dateText: {

    fontSize: 16,

    textAlign: 'center',

    color: '#0f172a',

  },

  birthdayBox: {

    backgroundColor: '#fff7ed',

    borderColor: '#fb923c',

    borderWidth: 1,

    borderRadius: 10,

    padding: 12,

    marginBottom: 16,

  },

  birthdayTitle: {

    fontSize: 16,

    fontWeight: 'bold',

    color: '#b45309',

    marginBottom: 4,

  },

  birthdayName: {

    fontSize: 15,

    color: '#78350f',

  },

  input: {

    borderWidth: 1,

    borderColor: '#94a3b8',

    borderRadius: 8,

    padding: 12,

    fontSize: 16,

    height: 120,

    textAlignVertical: 'top',

    backgroundColor: '#ffffff',

    marginBottom: 20,

  },

  saveButton: {

    backgroundColor: '#2563EB',

    paddingVertical: 14,

    borderRadius: 10,

    alignItems: 'center',

  },

  saveButtonText: {

    color: '#fff',

    fontSize: 16,

    fontWeight: 'bold',

  },

  holidaySection: {

    marginTop: 30,

    padding: 12,

    backgroundColor: '#ecfeff',

    borderRadius: 10,

  },

});



export default CalendarScreen;

