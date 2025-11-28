export interface GetAccessTokenParams {
  company_name: string;
  secret_token: string;
}

export interface GetAccessTokenResponse {
  client_token: string;
  state: string;
  status: boolean;
}

export interface DocumentField {
  example: string | null;
  label: string;
  paramname: string;
  valuelist: string[] | string | null;
}

// Legacy interface for DocumentDropdown component (not used in new flow)
export interface Document {
  description: string;
  doctype: string;
  logo: string;
}

// New interfaces for search API
export interface DocumentInfo {
  description: string;
  doctype: string;
  logo: string;
  required_parameters: Array<{
    example: string | null;
    label: string;
    paramname: string;
    valuelist: string[] | string | null;
  }>;
}

export interface IssuerDetail {
  documents_info: DocumentInfo[];
  issuerid: string;
  name: string;
  orgid: string;
}

export interface GetListOfIssuersInDetailParams {
  client_token: string;
  state: string;
  page?: number;
  all_data?: boolean;
  search?: string;
}

export interface GetListOfIssuersInDetailResponse {
  count: number;
  current_page: number;
  per_page: number;
  results: IssuerDetail[];
  total_pages: number;
}

// New interface for digi_url API
export interface GenerateDigiUrlParams {
  client_token: string;
  redirect_url: string;
  company_name: string;
  documents?: string;
  pan_name?: string;
  pan_no?: string;
  other_documents?: Array<{
    doctype: string;
    orgid: string;
    consent: string;
    [key: string]: any; // For dynamic fields like dlno, policy_number, etc.
  }>;
}

export interface GenerateDigiUrlResponse {
  code: number;
  msg: string;
  status: string;
  success: boolean;
  url: string;
}

export interface SendEntireDataParams {
  client_token: string;
  state: string;
  status: boolean;
}

export interface SendEntireDataResponse {
  code: number;
  data: {
    aadhar_address: string | null;
    aadhar_filename: string;
    aadhar_img_filename: string;
    aadhar_no: string | null;
    aadhar_xml: string;
    adharimg: string;
    country: string | null;
    date_time: string;
    dist: string | null;
    dob: string | null;
    fathername: string | null;
    gender: string | null;
    house: string | null;
    locality: string | null;
    name: string | null;
    name_on_pan: string | null;
    other_documents_files: Record<string, any>;
    pan_image_path: string;
    pan_number: string | null;
    pincode: string | null;
    state: string | null;
  };
  msg: string;
  status: string;
  success: boolean;
}

export class MeonDigilockerSDK {
  private companyName: string;
  private secretToken: string;
  private clientToken: string | null = null;
  private state: string | null = null;
  private timeout: number = 30000;

  constructor(companyName: string, secretToken: string) {
    if (!companyName || typeof companyName !== 'string' || companyName.trim() === '') {
      throw new Error('company_name is required and must be a non-empty string');
    }
    if (!secretToken || typeof secretToken !== 'string' || secretToken.trim() === '') {
      throw new Error('secret_token is required and must be a non-empty string');
    }

    this.companyName = companyName.trim();
    this.secretToken = secretToken.trim();
  }

  /**
   * Helper method to make HTTP requests using fetch
   */
  private async makeRequest<T>(
    url: string,
    options: {
      method?: string;
      body?: any;
      headers?: Record<string, string>;
    } = {}
  ): Promise<T> {
    const { method = 'POST', body, headers = {} } = options;

    const defaultHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: defaultHeaders,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Log raw response details
      console.log(`[makeRequest] Response Status: ${response.status} ${response.statusText}`);
      console.log(`[makeRequest] Response OK: ${response.ok}`);
      console.log(`[makeRequest] Response URL: ${response.url}`);

      if (!response.ok) {
        let errorMessage = `HTTP Error: ${response.status}`;
        try {
          const errorData = await response.json();
          console.log(`[makeRequest] Error Response:`, JSON.stringify(errorData, null, 2));
          errorMessage = errorData?.message || errorMessage;
        } catch {
          // If response is not JSON, use status text
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      // Get response text first to see raw response
      const responseText = await response.text();
      console.log(`[makeRequest] Raw Response Text:`, responseText);
      
      let data: T;
      try {
        data = JSON.parse(responseText) as T;
        console.log(`[makeRequest] Parsed Response:`, JSON.stringify(data, null, 2));
      } catch (parseError) {
        console.error(`[makeRequest] JSON Parse Error:`, parseError);
        throw new Error(`Failed to parse response as JSON: ${parseError}`);
      }
      
      return data;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      throw error;
    }
  }

  /**
   * API 1: Get Access Token (Digilocker API)
   */
  async getAccessToken(): Promise<GetAccessTokenResponse> {
    const requestBody = {
      company_name: this.companyName,
      secret_token: this.secretToken,
    };

    // Print the payload being sent to get_access_token API
    console.log('=== get_access_token API Request ===');
    console.log('URL: https://digilocker.meon.co.in/get_access_token');
    console.log('Method: POST');
    console.log('Payload:', JSON.stringify(requestBody, null, 2));
    console.log('===================================');

    try {
      const response = await this.makeRequest<GetAccessTokenResponse>(
        'https://digilocker.meon.co.in/get_access_token',
        {
          method: 'POST',
          body: requestBody,
        }
      );

      if (!response.status || !response.client_token || !response.state) {
        throw new Error('Invalid response from get_access_token API');
      }

      this.clientToken = response.client_token;
      this.state = response.state;

      return response;
    } catch (error: any) {
      throw new Error(`Failed to get access token: ${error.message}`);
    }
  }

  /**
   * API 2: Send Entire Data
   */
  async sendEntireData(params: SendEntireDataParams): Promise<SendEntireDataResponse> {
    if (!params.client_token || typeof params.client_token !== 'string') {
      throw new Error('client_token is required');
    }
    if (!params.state || typeof params.state !== 'string') {
      throw new Error('state is required');
    }
    if (typeof params.status !== 'boolean') {
      throw new Error('status must be a boolean');
    }

    // Print the payload being sent to send_entire_data API
    console.log('=== send_entire_data API Request ===');
    console.log('URL: https://digilocker.meon.co.in/v2/send_entire_data');
    console.log('Method: POST');
    console.log('Payload:', JSON.stringify(params, null, 2));
    console.log('===================================');

    try {
      const response = await this.makeRequest<SendEntireDataResponse>(
        'https://digilocker.meon.co.in/v2/send_entire_data',
        {
          method: 'POST',
          body: params,
        }
      );

      // Print the response received from send_entire_data API
      console.log('=== send_entire_data API Response ===');
      console.log('Full Response:', JSON.stringify(response, null, 2));
      console.log('Response Code:', response?.code);
      console.log('Response Success:', response?.success);
      console.log('Response Status:', response?.status);
      console.log('Response Message:', response?.msg);
      console.log('Response Data:', JSON.stringify(response?.data, null, 2));
      console.log('=====================================');

      if (!response.success) {
        throw new Error(`API returned unsuccessful status: ${response.msg || 'Unknown error'}`);
      }

      return response;
    } catch (error: any) {
      throw new Error(`Failed to send entire data: ${error.message}`);
    }
  }

  /**
   * API 3: Get List of Issuers in Detail (Search API - Digilocker API)
   */
  async getListOfIssuersInDetail(
    params: GetListOfIssuersInDetailParams
  ): Promise<GetListOfIssuersInDetailResponse> {
    if (!params.client_token || typeof params.client_token !== 'string') {
      throw new Error('client_token is required');
    }
    if (!params.state || typeof params.state !== 'string') {
      throw new Error('state is required');
    }

    const requestBody = {
      client_token: params.client_token,
      state: params.state,
      page: params.page || 1,
      all_data: params.all_data || false,
      search: params.search || '',
    };

    // Print the payload being sent to get_list_of_issuers_in_detail API
    console.log('=== get_list_of_issuers_in_detail API Request ===');
    console.log('URL: https://digilocker.meon.co.in/get_list_of_issuers_in_detail');
    console.log('Method: POST');
    console.log('Payload:', JSON.stringify(requestBody, null, 2));
    console.log('==================================================');

    try {
      const response = await this.makeRequest<GetListOfIssuersInDetailResponse>(
        'https://digilocker.meon.co.in/get_list_of_issuers_in_detail',
        {
          method: 'POST',
          body: requestBody,
        }
      );

      if (!response.results || !Array.isArray(response.results)) {
        throw new Error('Invalid response from get_list_of_issuers_in_detail API');
      }

      return response;
    } catch (error: any) {
      throw new Error(`Failed to get list of issuers: ${error.message}`);
    }
  }

  /**
   * API 4: Generate DigiLocker URL (Digilocker API)
   */
  async generateDigiUrl(params: GenerateDigiUrlParams): Promise<GenerateDigiUrlResponse> {
    if (!params.client_token || typeof params.client_token !== 'string') {
      throw new Error('client_token is required');
    }
    if (!params.redirect_url || typeof params.redirect_url !== 'string') {
      throw new Error('redirect_url is required');
    }
    if (!params.company_name || typeof params.company_name !== 'string') {
      throw new Error('company_name is required');
    }

    const requestBody = {
      client_token: params.client_token,
      redirect_url: params.redirect_url,
      company_name: params.company_name,
      documents: 'aadhaar,pan',
      pan_name: params.pan_name || '',
      pan_no: params.pan_no || '',
      other_documents: params.other_documents || [],
    };

    // Print the payload being sent to digi_url API
    console.log('=== digi_url API Request ===');
    console.log('URL: https://digilocker.meon.co.in/digi_url');
    console.log('Method: POST');
    console.log('Payload:', JSON.stringify(requestBody, null, 2));
    console.log('============================');

    try {
      const response = await this.makeRequest<GenerateDigiUrlResponse>(
        'https://digilocker.meon.co.in/digi_url',
        {
          method: 'POST',
          body: requestBody,
        }
      );

      if (!response.success || !response.url) {
        throw new Error(`API returned unsuccessful status: ${response.msg || 'Unknown error'}`);
      }

      return response;
    } catch (error: any) {
      throw new Error(`Failed to generate DigiLocker URL: ${error.message}`);
    }
  }

  /**
   * Get stored client token
   */
  getClientToken(): string | null {
    return this.clientToken;
  }

  /**
   * Get stored state
   */
  getState(): string | null {
    return this.state;
  }
}

// Export React Native components
export { DocumentDropdown, DynamicFormFields, DigilockerForm } from './components';

export default MeonDigilockerSDK;

