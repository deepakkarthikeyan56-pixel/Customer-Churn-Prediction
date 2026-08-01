import React from 'react';
import { useToast } from '../context/ToastContext';
import { reportAPI } from '../api/api';
import { FileText, FileSpreadsheet, Download, BarChart3, PieChart, Activity } from 'lucide-react';

const Reports = () => {
  const toast = useToast();

  const downloadReport = async (type) => {
    try {
      let res;
      let filename;
      if (type === 'pdf') {
        res = await reportAPI.downloadPDF();
        filename = 'churn_report.pdf';
      } else if (type === 'csv') {
        res = await reportAPI.downloadCSV();
        filename = 'predictions.csv';
      } else {
        res = await reportAPI.downloadExcel();
        filename = 'predictions.xlsx';
      }
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`${type.toUpperCase()} report downloaded`);
    } catch {
      toast.error('Download failed. Generate some predictions first.');
    }
  };

  const reportTypes = [
    {
      icon: FileText,
      title: 'PDF Report',
      desc: 'Comprehensive prediction report with summary, accuracy metrics, and analysis.',
      format: 'PDF',
      color: 'red',
      type: 'pdf',
    },
    {
      icon: FileSpreadsheet,
      title: 'CSV Export',
      desc: 'Raw prediction data in CSV format for further analysis in Excel or Google Sheets.',
      format: 'CSV',
      color: 'green',
      type: 'csv',
    },
    {
      icon: FileSpreadsheet,
      title: 'Excel Report',
      desc: 'Formatted Excel workbook with prediction data and statistics.',
      format: 'XLSX',
      color: 'blue',
      type: 'excel',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Reports</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Download prediction and analysis reports</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {reportTypes.map((r) => (
          <div key={r.type} className="card-hover text-center">
            <div className={`w-16 h-16 mx-auto mb-4 bg-${r.color}-100 dark:bg-${r.color}-900/30 rounded-2xl flex items-center justify-center`}>
              <r.icon className={`w-8 h-8 text-${r.color}-500`} />
            </div>
            <h3 className="font-bold text-gray-900 dark:text-white mb-2">{r.title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{r.desc}</p>
            <button
              onClick={() => downloadReport(r.type)}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" /> Download {r.format}
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 className="font-bold text-gray-900 dark:text-white mb-4">Report Contents</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: BarChart3, label: 'Prediction Summary', color: 'blue' },
            { icon: Activity, label: 'Accuracy Report', color: 'green' },
            { icon: PieChart, label: 'Churn Distribution', color: 'purple' },
            { icon: FileText, label: 'Detailed Results', color: 'orange' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
              <item.icon className={`w-8 h-8 text-${item.color}-500`} />
              <span className="font-medium text-gray-900 dark:text-white text-sm">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Reports;
