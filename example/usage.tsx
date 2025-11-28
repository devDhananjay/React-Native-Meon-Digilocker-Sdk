import React from 'react';
import { View, StyleSheet } from 'react-native';
import { DigilockerForm } from '../src/index';

/**
 * Example usage of Meon DigiLocker SDK for React Native
 * 
 * This demonstrates how simple it is to integrate the SDK.
 * All API calls and logic are handled internally by the DigilockerForm component.
 * 
 * You just need to provide:
 * - companyName: Your company name
 * - secretToken: Your secret token
 * - Optional: redirectUrl (default: https://rekyc.meon.co.in/)
 * - Optional: onSuccess callback to handle successful verification (receives full API response)
 * - Optional: onError callback to handle errors
 */
function App() {
  const handleSuccess = (data: any) => {
    console.log('Document verification successful!', data);
    // Handle the verified document data here
    // data contains the full API response from send_entire_data:
    // - code, msg, status, success
    // - data object with all document information like:
    //   - aadhar_no, pan_number, name, dob, etc.
    //   - other_documents_files with all document URLs
  };

  const handleError = (error: string) => {
    console.error('Error:', error);
    // Handle errors here
  };

  return (
    <View style={styles.container}>
      <DigilockerForm
        companyName="democapital"
        secretToken="cy7Kw2rWqdzVo2KPxlU0ymd9uRQKPSsb"
        redirectUrl="https://rekyc.meon.co.in/"
        onSuccess={handleSuccess}
        onError={handleError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
});

export default App;

