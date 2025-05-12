import { Data } from "../models/data.model";

export interface Term {
    president: string;
    name: string;
    start: string; // YYYY-MM-DD
    end: string;   // YYYY-MM-DD
  }
  
 export interface GroupedByTerm {
    termLabel: string;
    president: string;
    presidentName: string;
    name: string;
    start: string;
    end: string;
    documents: Data[];
  }