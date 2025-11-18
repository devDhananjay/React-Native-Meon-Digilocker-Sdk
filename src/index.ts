import axios, { AxiosInstance } from 'axios';

export interface GetAccessTokenParams {
  company_name: string;
  secret_token: string;
}

export interface GetAccessTokenResponse {
  client_token: string;
  state: string;
  status: boolean;
}

export interface Issuer {
  issuerid: string;
  name: string;
  orgid: string;
}

export interface SelectedIssuerResponse {
  selected_issuers: Issuer[];
}

export interface Document {
  description: string;
  doctype: string;
  logo: string;
}

export interface GetDocumentsResponse {
  issuers_documents: Document[];
  success: boolean;
}

export interface DocumentField {
  example: string;
  label: string;
  paramname: string;
  valuelist: string[] | null;
}

export interface GetDocumentFieldsResponse {
  digilocker_fields: DocumentField[];
  doctype: string;
  org_id: string;
}

export interface DigilockerDocument {
  select_issuer: string;
  select_docuement: string;
  orgid: string;
  doctype: string;
  [key: string]: string; // Dynamic fields
}

export interface SubmitDocumentsParams {
  selected_issuer: string;
  get_documents: string;
  digilocker_documents: DigilockerDocument[];
  [key: string]: any; // Other optional fields
}

export interface SubmitDocumentsResponse {
  message: string;
  redirect: boolean;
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
  private axiosInstance: AxiosInstance;

  constructor(companyName: string, secretToken: string) {
    if (!companyName || typeof companyName !== 'string' || companyName.trim() === '') {
      throw new Error('company_name is required and must be a non-empty string');
    }
    if (!secretToken || typeof secretToken !== 'string' || secretToken.trim() === '') {
      throw new Error('secret_token is required and must be a non-empty string');
    }

    this.companyName = companyName.trim();
    this.secretToken = secretToken.trim();
    
    this.axiosInstance = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * API 1: Get Access Token
   */
  async getAccessToken(): Promise<GetAccessTokenResponse> {
    try {
      const response = await this.axiosInstance.post<GetAccessTokenResponse>(
        'https://digilocker.meon.co.in/get_access_token',
        {
          company_name: this.companyName,
          secret_token: this.secretToken,
        }
      );

      if (!response.data.status || !response.data.client_token || !response.data.state) {
        throw new Error('Invalid response from get_access_token API');
      }

      this.clientToken = response.data.client_token;
      this.state = response.data.state;

      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`Failed to get access token: ${error.message}`);
    }
  }

  /**
   * API 2: Get Selected Issuers
   */
  async getSelectedIssuers(position: number = 2): Promise<SelectedIssuerResponse> {
    if (!Number.isInteger(position) || position < 0) {
      throw new Error('position must be a non-negative integer');
    }

    try {
      const response = await this.axiosInstance.post<SelectedIssuerResponse>(
        'https://live.meon.co.in/selected_issuer',
        { position },
        {
          headers: {
            'accept': '/',
            'accept-language': 'en-US,en;q=0.9',
            'origin': 'https://live.meon.co.in',
          },
        }
      );

      if (!response.data.selected_issuers || !Array.isArray(response.data.selected_issuers)) {
        throw new Error('Invalid response from selected_issuer API');
      }

      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`Failed to get selected issuers: ${error.message}`);
    }
  }

  /**
   * API 3: Get Documents
   */
  async getDocuments(orgId: string): Promise<GetDocumentsResponse> {
    if (!orgId || typeof orgId !== 'string' || orgId.trim() === '') {
      throw new Error('org_id is required and must be a non-empty string');
    }

    try {
      const response = await this.axiosInstance.post<GetDocumentsResponse>(
        'https://live.meon.co.in/get_documents',
        { org_id: orgId.trim() },
        {
          headers: {
            'accept': '/',
            'accept-language': 'en-US,en;q=0.9',
            'origin': 'https://live.meon.co.in',
          },
        }
      );

      if (!response.data.success || !Array.isArray(response.data.issuers_documents)) {
        throw new Error('Invalid response from get_documents API');
      }

      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`Failed to get documents: ${error.message}`);
    }
  }

  /**
   * API 4: Get Document Fields
   */
  async getDocumentFields(
    issuerName: string,
    doctype: string,
    orgId: string
  ): Promise<GetDocumentFieldsResponse> {
    if (!issuerName || typeof issuerName !== 'string' || issuerName.trim() === '') {
      throw new Error('issuer_name is required and must be a non-empty string');
    }
    if (!doctype || typeof doctype !== 'string' || doctype.trim() === '') {
      throw new Error('doctype is required and must be a non-empty string');
    }
    if (!orgId || typeof orgId !== 'string' || orgId.trim() === '') {
      throw new Error('org_id is required and must be a non-empty string');
    }

    try {
      const response = await this.axiosInstance.post<GetDocumentFieldsResponse>(
        'https://live.meon.co.in/get_document_fields',
        {
          issuer_name: issuerName.trim(),
          doctype: doctype.trim(),
          org_id: orgId.trim(),
        },
        {
          headers: {
            'accept': '/',
            'accept-language': 'en-US,en;q=0.9',
            'origin': 'https://live.meon.co.in',
          },
        }
      );

      if (!response.data.digilocker_fields || !Array.isArray(response.data.digilocker_fields)) {
        throw new Error('Invalid response from get_document_fields API');
      }

      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`Failed to get document fields: ${error.message}`);
    }
  }

  /**
   * API 5: Submit Documents (digilocker_documents2)
   */
  async submitDocuments(
    params: SubmitDocumentsParams,
    companyPath: string = 'shashank'
  ): Promise<SubmitDocumentsResponse> {
    if (!params.selected_issuer || typeof params.selected_issuer !== 'string') {
      throw new Error('selected_issuer is required');
    }
    if (!params.get_documents || typeof params.get_documents !== 'string') {
      throw new Error('get_documents is required');
    }
    if (!params.digilocker_documents || !Array.isArray(params.digilocker_documents) || params.digilocker_documents.length === 0) {
      throw new Error('digilocker_documents is required and must be a non-empty array');
    }

    // Validate each document in the array
    params.digilocker_documents.forEach((doc, index) => {
      if (!doc.select_issuer || !doc.select_docuement || !doc.orgid || !doc.doctype) {
        throw new Error(`Document at index ${index} is missing required fields`);
      }
    });

    try {
      const response = await this.axiosInstance.post<SubmitDocumentsResponse>(
        `https://live.meon.co.in/${companyPath}/bgv_check/kyc_post/digilocker_documents2`,
        params,
        {
          headers: {
            'accept': 'application/json, text/javascript, */*; q=0.01',
            'accept-language': 'en-US,en;q=0.9',
            'content-type': 'application/json; charset=UTF-8',
            'origin': 'https://live.meon.co.in',
            'x-requested-with': 'XMLHttpRequest',
          },
        }
      );

      if (!response.data.url) {
        throw new Error('Invalid response from digilocker_documents2 API - missing URL');
      }

      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`Failed to submit documents: ${error.message}`);
    }
  }

  /**
   * API 6: Send Entire Data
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

    try {
      const response = await this.axiosInstance.post<SendEntireDataResponse>(
        'https://digilocker.meon.co.in/v2/send_entire_data',
        params
      );

      if (!response.data.success) {
        throw new Error(`API returned unsuccessful status: ${response.data.msg || 'Unknown error'}`);
      }

      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(`API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
      }
      throw new Error(`Failed to send entire data: ${error.message}`);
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

// Export React components
export { DocumentDropdown, DynamicFormFields } from './components';

export default MeonDigilockerSDK;

