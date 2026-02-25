
"use client";

import React, { useEffect, useState } from 'react';
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { assetService } from "@/app/api/assetService";

interface SpreadsheetPreviewProps {
  url: string;
  extension: string;
}

export default function SpreadsheetPreview({ url, extension }: SpreadsheetPreviewProps) {
  const [data, setData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const blob = await assetService.downloadBlob(url);

        if (extension === 'csv') {
          const text = await blob.text();
          Papa.parse(text, {
            header: true,
            preview: 100, // Limit to 100 rows for preview
            complete: (results: any) => {
              if (results.data && results.data.length > 0) {
                const head = results.meta.fields || Object.keys(results.data[0] || {});
                setHeaders(head);
                setData(results.data);
              }
            },
            error: (err: any) => {
                throw new Error(err.message);
            }
          });
        } else if (['xlsx', 'xls'].includes(extension)) {
          const arrayBuffer = await blob.arrayBuffer();
          const workbook = XLSX.read(arrayBuffer);
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 }).slice(0, 100); // Limit 100 rows
          
          if (jsonData && jsonData.length > 0) {
             const head = jsonData[0] as string[];
             const rows = jsonData.slice(1);
             setHeaders(head);
             setData(rows);
          }
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (url) {
      fetchData();
    }
  }, [url, extension]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Loading spreadsheet...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!headers.length && !data.length) {
      return (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
            No data found.
        </div>
      );
  }

  return (
    <div className="overflow-auto max-h-[600px] border rounded-md">
      <table className="w-full text-sm text-left">
        <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0">
          <tr>
            {headers.map((h: string, i: number) => <th key={i} className="px-6 py-3">{h || `Col ${i+1}`}</th>)}
          </tr>
        </thead>
        <tbody>
          {data.map((row: any, i: number) => (
            <tr key={i} className="bg-white border-b hover:bg-gray-50">
              {extension === 'csv' 
                ? headers.map((h: string) => <td key={`${i}-${h}`} className="px-6 py-4 truncate max-w-[200px]">{row[h]}</td>)
                : headers.map((_, j: number) => <td key={`${i}-${j}`} className="px-6 py-4 truncate max-w-[200px]">{row[j]}</td>)
              }
            </tr>
          ))}
        </tbody>
      </table>
      <div className="p-2 text-xs text-gray-500 text-center bg-gray-50">Showing first 100 rows</div>
    </div>
  );
}
