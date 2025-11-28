import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { WebView } from 'react-native-webview';
import MeonDigilockerSDK, {
  IssuerDetail,
  DocumentInfo,
  DocumentField,
  SendEntireDataResponse,
} from '../index';
import DynamicFormFields from './DynamicFormFields';

interface DigilockerFormProps {
  companyName: string;
  secretToken: string;
  redirectUrl?: string;
  onSuccess?: (data: SendEntireDataResponse) => void;
  onError?: (error: string) => void;
}

const DigilockerForm: React.FC<DigilockerFormProps> = ({
  companyName,
  secretToken,
  redirectUrl = 'https://digilocker.meon.co.in/digilocker/thank-you-page',
  onSuccess,
  onError,
}) => {
  const [sdk] = useState(() => new MeonDigilockerSDK(companyName, secretToken));
  
  const [searchTerm, setSearchTerm] = useState('');
  const [issuers, setIssuers] = useState<IssuerDetail[]>([]);
  const [selectedIssuer, setSelectedIssuer] = useState<IssuerDetail | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<DocumentInfo | null>(null);
  const [fields, setFields] = useState<DocumentField[]>([]);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [webviewUrl, setWebviewUrl] = useState<string | null>(null);
  const [webviewVisible, setWebviewVisible] = useState(false);
  const [clientToken, setClientToken] = useState<string | null>(null);
  const [state, setState] = useState<string | null>(null);
  const [dataFetched, setDataFetched] = useState(false); // Prevent multiple calls
  const webViewRef = React.useRef<any>(null); // Reference to WebView for manual navigation

  // Get access token on component mount
  useEffect(() => {
    const initializeSDK = async () => {
      try {
        setLoading(true);
        const tokenResponse = await sdk.getAccessToken();
        setClientToken(tokenResponse.client_token);
        setState(tokenResponse.state);
      } catch (err: any) {
        const errorMessage = err.message || 'Failed to initialize SDK';
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setLoading(false);
      }
    };
    initializeSDK();
  }, []);

  // Search issuers when search term changes (with debounce)
  useEffect(() => {
    if (!clientToken || !state) return;

    const timeoutId = setTimeout(() => {
      if (searchTerm.trim().length >= 2) {
        searchIssuers(searchTerm.trim());
      } else {
        setIssuers([]);
        setSelectedIssuer(null);
        setSelectedDocument(null);
        setFields([]);
        setFieldValues({});
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchTerm, clientToken, state]);

  const searchIssuers = async (search: string) => {
    if (!clientToken || !state) return;

    try {
      setLoading(true);
      setError(null);
      const response = await sdk.getListOfIssuersInDetail({
        client_token: clientToken,
        state: state,
        page: 1,
        all_data: false,
        search: search,
      });
      setIssuers(response.results);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to search issuers';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleIssuerSelect = (issuer: IssuerDetail) => {
    setSelectedIssuer(issuer);
    setSelectedDocument(null);
    setFields([]);
    setFieldValues({});
  };

  const handleDocumentSelect = (document: DocumentInfo) => {
    setSelectedDocument(document);
    setFields(document.required_parameters || []);
    
    // Reset field values when document changes
    const initialValues: Record<string, string> = {};
    (document.required_parameters || []).forEach(field => {
      initialValues[field.paramname] = '';
    });
    setFieldValues(initialValues);
  };

  const handleSubmit = async () => {
    if (!selectedDocument || !selectedIssuer || !clientToken || !state) {
      const errorMessage = 'Please fill all required fields';
      setError(errorMessage);
      onError?.(errorMessage);
      return;
    }

    // Validate all required fields are filled
    const missingFields = fields.filter(field => {
      const value = fieldValues[field.paramname];
      return !value || value.trim() === '';
    });

    if (missingFields.length > 0) {
      const errorMessage = 'Please fill all required fields';
      setError(errorMessage);
      onError?.(errorMessage);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Ensure we have valid token and state before generating URL
      let currentClientToken = clientToken;
      let currentState = state;

      // If token/state are missing, get new ones
      if (!currentClientToken || !currentState) {
        console.log('[DigilockerForm] Getting new access token before digi_url');
        const tokenResponse = await sdk.getAccessToken();
        currentClientToken = tokenResponse.client_token;
        currentState = tokenResponse.state;
        setClientToken(currentClientToken);
        setState(currentState);
      }

      // Prepare other_documents array
      const otherDocument: any = {
        doctype: selectedDocument.doctype,
        orgid: selectedIssuer.orgid,
        consent: 'Y',
      };

      // Add all dynamic field values to other_document
      Object.keys(fieldValues).forEach(key => {
        if (fieldValues[key]) {
          otherDocument[key] = fieldValues[key];
        }
      });

      console.log('[DigilockerForm] Generating digi_url with token:', currentClientToken?.substring(0, 10) + '...');
      console.log('[DigilockerForm] Generating digi_url with state:', currentState?.substring(0, 10) + '...');

      // Generate DigiLocker URL - MUST use the same token/state that will be used for send_entire_data
      const urlResponse = await sdk.generateDigiUrl({
        client_token: currentClientToken,
        redirect_url: redirectUrl,
        company_name: companyName,
        other_documents: [otherDocument],
      });

      // Store the token/state used for digi_url so we can use the same for send_entire_data
      setClientToken(currentClientToken);
      setState(currentState);

      console.log('[DigilockerForm] digi_url generated successfully, stored token/state for later use');

      // Reset flags when opening new webview
      setDataFetched(false);
      
      console.log('[DigilockerForm] 🌐 Opening WebView with DigiLocker URL');
      console.log('[DigilockerForm] URL:', urlResponse.url);
      console.log('[DigilockerForm] Expected redirect URL:', redirectUrl);
      
      // Open webview with the URL
      setWebviewUrl(urlResponse.url);
      setWebviewVisible(true);

    } catch (err: any) {
      const errorMessage = err.message || 'Failed to generate DigiLocker URL';
      setError(errorMessage);
      onError?.(errorMessage);
      setLoading(false);
    }
  };

  const handleWebViewNavigationStateChange = async (navState: any) => {
    // Prevent multiple calls
    if (dataFetched) {
      console.log('[DigilockerForm] ⚠️ Already fetched data, skipping...');
      return;
    }

    const currentUrl = navState.url || '';
    
    // ============================================
    // COMPLETION DETECTION LOGIC - DETAILED LOGS
    // ============================================
    console.log('\n========== WebView Navigation Event ==========');
    console.log('[DigilockerForm] 📍 Current URL:', currentUrl);
    console.log('[DigilockerForm] ⏳ Page Loading:', navState.loading ? 'YES (still loading)' : 'NO (loaded)');
    console.log('[DigilockerForm] ⬅️ Can Go Back:', navState.canGoBack);
    console.log('[DigilockerForm] ➡️ Can Go Forward:', navState.canGoForward);
    console.log('[DigilockerForm] 📊 Title:', navState.title || 'N/A');

    // ============================================
    // COMPLETION DETECTION CRITERIA
    // ============================================
    // We detect completion based on TWO conditions:
    // 1. Success/Callback URL detected (DigiLocker consent completed)
    // 2. Page has finished loading (!navState.loading)
    // NOTE: We don't check for redirect URL or thank-you page here
    // because we wait for DigiLocker to automatically redirect to thank-you page
    
    const isSuccessUrl = currentUrl.includes('success') || currentUrl.includes('callback');

    // Log detection criteria
    console.log('\n========== Completion Detection Criteria ==========');
    console.log('[DigilockerForm] 🔍 Checking completion criteria...');
    console.log('[DigilockerForm]   1. Success/Callback URL:', isSuccessUrl ? '✅ YES' : '❌ NO');
    console.log('[DigilockerForm]   2. Page Loaded:', !navState.loading ? '✅ YES' : '❌ NO (still loading)');
    
    const allConditionsMet = currentUrl && isSuccessUrl && !navState.loading;
    console.log('[DigilockerForm] 🎯 All conditions met:', allConditionsMet ? '✅ YES - COMPLETION DETECTED!' : '❌ NO - Waiting...');
    console.log('==================================================\n');

  };

  if (webviewVisible && webviewUrl) {
    return (
      <View style={styles.webviewContainer}>
        <View style={styles.webviewHeader}>
          <TouchableOpacity
            onPress={() => {
              setWebviewVisible(false);
              setWebviewUrl(null);
              setLoading(false);
            }}
            style={styles.closeButton}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
        <WebView
          ref={webViewRef}
          source={{ uri: webviewUrl }}
          onNavigationStateChange={handleWebViewNavigationStateChange}
          onLoadStart={(navState) => {
            const url = navState.nativeEvent.url || '';
            console.log('\n========== WebView Load Start ==========');
            console.log('[DigilockerForm] 🔄 WebView started loading URL:', url);
            console.log('[DigilockerForm] 📍 This happens when navigation begins');
            console.log('==========================================\n');
          }}
          onLoadEnd={(navState) => {
            const url = navState.nativeEvent.url || '';
            console.log('\n========== WebView Load End ==========');
            console.log('[DigilockerForm] ✅ WebView page loaded completely');
            console.log('[DigilockerForm] 📍 Loaded URL:', url);
            
            // Check if it's the thank-you page (redirect URL)
            // This will be triggered after DigiLocker automatically redirects to thank-you page
            const isRedirectUrl = redirectUrl && url.includes(redirectUrl);
            const isThankYouPage = url.includes('thank-you') || 
                                  url.includes('thankyou') || 
                                  url.includes('Thank-You') ||
                                  url.includes('thank-you-page') ||
                                  url.includes('thank');
            
            console.log('[DigilockerForm] 🔍 Checking for thank-you page...');
            console.log('[DigilockerForm]   URL contains redirectUrl:', isRedirectUrl);
            console.log('[DigilockerForm]   URL contains thank-you keywords:', isThankYouPage);
            
            // If thank-you page detected and not already fetched
            if ((isRedirectUrl || isThankYouPage) && !dataFetched) {
              console.log('[DigilockerForm] 🎉🎉🎉 THANK-YOU PAGE DETECTED IN onLoadEnd 🎉🎉🎉');
              console.log('[DigilockerForm] ✅ Thank-you page is now visible to user');
              console.log('[DigilockerForm] ⏰ Starting 5 second timer before calling send_entire_data...');
              console.log('[DigilockerForm] 💡 Reason: Server needs time to process the verification data');
              
              setDataFetched(true); // Prevent multiple calls

              // Wait 5 seconds for the redirect URL to fully process on the server side
              // User will see the thank-you page during this time
              setTimeout(async () => {
                try {
                  // CRITICAL: Use the SAME client_token and state that were used in digi_url API
                  if (!clientToken || !state) {
                    console.error('[DigilockerForm] ERROR: client_token or state is missing! Cannot fetch data.');
                    throw new Error('Missing authentication token. Please try again.');
                  }

                  console.log('[DigilockerForm] ⏰ 5 seconds passed, thank-you page was visible to user');
                  console.log('[DigilockerForm] Now calling send_entire_data API...');
                  console.log('[DigilockerForm] Using token:', clientToken.substring(0, 10) + '...');
                  console.log('[DigilockerForm] Using state:', state.substring(0, 10) + '...');

                  // Use the SAME token and state that were used for digi_url
                  const finalResponse = await sdk.sendEntireData({
                    client_token: clientToken,
                    state: state,
                    status: true,
                  });
                  
                  console.log('[DigilockerForm] ✅ send_entire_data response received');
                  console.log('[DigilockerForm] Response success:', finalResponse.success);
                  console.log('[DigilockerForm] Response code:', finalResponse.code);
                  console.log('[DigilockerForm] Response data:', finalResponse.data ? '✅ Data received' : '❌ Data is null');
                  
                  // Close WebView after successful data fetch
                  setWebviewVisible(false);
                  setWebviewUrl(null);
                  setLoading(false);
                  setDataFetched(false); // Reset for next time
                  
                  // Return entire response to frontend
                  onSuccess?.(finalResponse);
                  Alert.alert('Success', 'Document verification completed successfully!');
                } catch (err: any) {
                  console.error('[DigilockerForm] ❌ Error in send_entire_data:', err);
                  const errorMessage = err.message || 'Failed to complete verification';
                  setError(errorMessage);
                  onError?.(errorMessage);
                  setWebviewVisible(false);
                  setWebviewUrl(null);
                  setLoading(false);
                  setDataFetched(false); // Reset on error
                }
              }, 5000); // Wait 5 seconds - user sees thank-you page during this time
            } else if (isThankYouPage || isRedirectUrl) {
              console.log('[DigilockerForm] ℹ️ Thank-you page detected but already processing or fetched');
            } else {
              console.log('[DigilockerForm] ℹ️ Not a thank-you page (yet)');
              console.log('[DigilockerForm]   Current URL:', url);
              console.log('[DigilockerForm]   Expected redirect URL:', redirectUrl);
            }
            console.log('========================================\n');
          }}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('[DigilockerForm] ❌ WebView error:', nativeEvent);
          }}
          onHttpError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('[DigilockerForm] ❌ WebView HTTP error:', nativeEvent);
          }}
          style={styles.webview}
          // Allow WebView to handle redirects automatically
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>DigiLocker Document Verification</Text>
      
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Search Box */}
      <View style={styles.section}>
        <Text style={styles.label}>
          Search Issuer <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          style={styles.searchInput}
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Search for issuer (e.g., Bajaj Allianz)"
          placeholderTextColor="#9CA3AF"
          editable={!loading && !!clientToken && !!state}
        />
        {searchTerm.length > 0 && searchTerm.length < 2 && (
          <Text style={styles.hintText}>Type at least 2 characters to search</Text>
        )}
      </View>

      {/* Issuer Selection */}
      {issuers.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.label}>
            Select Issuer <Text style={styles.required}>*</Text>
          </Text>
          {Platform.OS === 'ios' ? (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedIssuer?.issuerid || ''}
                onValueChange={(value) => {
                  const issuer = issuers.find(i => i.issuerid === value);
                  if (issuer) handleIssuerSelect(issuer);
                }}
                enabled={!loading}
              >
                <Picker.Item label="--Select Issuer--" value="" />
                {issuers.map(issuer => (
                  <Picker.Item key={issuer.issuerid} label={issuer.name} value={issuer.issuerid} />
                ))}
              </Picker>
            </View>
          ) : (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedIssuer?.issuerid || ''}
                onValueChange={(value) => {
                  const issuer = issuers.find(i => i.issuerid === value);
                  if (issuer) handleIssuerSelect(issuer);
                }}
                enabled={!loading}
              >
                <Picker.Item label="--Select Issuer--" value="" />
                {issuers.map(issuer => (
                  <Picker.Item key={issuer.issuerid} label={issuer.name} value={issuer.issuerid} />
                ))}
              </Picker>
            </View>
          )}
        </View>
      )}

      {/* Document Selection */}
      {selectedIssuer && selectedIssuer.documents_info.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.label}>
            Select Document <Text style={styles.required}>*</Text>
          </Text>
          {Platform.OS === 'ios' ? (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedDocument?.doctype || ''}
                onValueChange={(value) => {
                  const doc = selectedIssuer.documents_info.find(d => d.doctype === value);
                  if (doc) handleDocumentSelect(doc);
                }}
                enabled={!loading}
              >
                <Picker.Item label="--Select Document--" value="" />
                {selectedIssuer.documents_info.map(doc => (
                  <Picker.Item key={doc.doctype} label={doc.description} value={doc.doctype} />
                ))}
              </Picker>
            </View>
          ) : (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={selectedDocument?.doctype || ''}
                onValueChange={(value) => {
                  const doc = selectedIssuer.documents_info.find(d => d.doctype === value);
                  if (doc) handleDocumentSelect(doc);
                }}
                enabled={!loading}
              >
                <Picker.Item label="--Select Document--" value="" />
                {selectedIssuer.documents_info.map(doc => (
                  <Picker.Item key={doc.doctype} label={doc.description} value={doc.doctype} />
                ))}
              </Picker>
            </View>
          )}
        </View>
      )}

      {/* Dynamic Form Fields */}
      {selectedDocument && fields.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Document Details</Text>
          <DynamicFormFields
            fields={fields}
            values={fieldValues}
            onChange={(values) => setFieldValues(values)}
          />
        </View>
      )}

      {/* Submit Button */}
      {selectedDocument && fields.length > 0 && (
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Submit & Verify</Text>
          )}
        </TouchableOpacity>
      )}

      {loading && !webviewVisible && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 24,
    textAlign: 'center',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  hintText: {
    marginTop: 4,
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  webviewContainer: {
    flex: 1,
  },
  webviewHeader: {
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  closeButtonText: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '500',
  },
  webview: {
    flex: 1,
  },
});

export default DigilockerForm;
