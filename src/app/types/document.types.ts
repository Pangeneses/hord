import { CategoryEnum, SubcategoryEnum } from './enum.types';

export interface HtmlDocument {
  userID: string;
  info: string;
  title: string;
  heading: string;
  category: CategoryEnum;
  subcategory: SubcategoryEnum;
  html: string;
  css: string;
  img: string[];
  audio: string[];
  video: string[];
  draft: boolean;
}

export interface HtmlDocumentExtended extends HtmlDocument {
  DocumentID: string;
  CreatedDate: string;
}

export interface HtmlDocumentsResponse {
  Documents: HtmlDocumentExtended[];
}
