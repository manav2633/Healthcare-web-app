'use client';
import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';

// Types
interface PatientDataPoint {
  age: number;
  value: number;
}

interface PatientInfo {
  name: string;
  dob: string;
  heightData: PatientDataPoint[];
  weightData: PatientDataPoint[];
}

interface PercentileData {
  P3: number[][];
  P10: number[][];
  P25: number[][];
  P50: number[][];
  P75: number[][];
  P90: number[][];
  P97: number[][];
}
type PatientDetails = {
  patientId: number;
  patientName: string;
  patientGender: "MALE" | "FEMALE";
  patientDob: string;
  patientMobile: string;
  latestVitals: any;
};

type WHOGrowthChartProps = {
  data?: {
    weightData: { age: number; value: number }[];
    heightData: { age: number; value: number }[];
  };
  patientDetails?: PatientDetails;
};
const WHOGrowthChartGirls: React.FC<WHOGrowthChartProps> = ({
  data,
  patientDetails,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);
  const [patientInfo, setPatientInfo] = useState<PatientInfo>({
    name: '',
    dob: '',
    heightData: [],
    weightData: []
  });

  const heightPercentiles: PercentileData = {
    P3: [
      [0, 45.6], [0.5, 52.0], [1, 69.6], [1.5, 75.8], [2, 80.7], [2.5, 84.6],
      [3, 87.4], [3.5, 90.1], [4, 92.5], [4.5, 94.9], [5, 97.1], [5.5, 99.3],
      [6, 101.6], [6.5, 103.8], [7, 106.0], [7.5, 108.3], [8, 110.5], [8.5, 112.8],
      [9, 115.1], [9.5, 117.4], [10, 119.8], [10.5, 122.2], [11, 124.8], [11.5, 127.5],
      [12, 130.4], [12.5, 133.3], [13, 136.1], [13.5, 138.7], [14, 140.9], [14.5, 142.7],
      [15, 144.2], [15.5, 145.2], [16, 145.9], [16.5, 146.4], [17, 146.7], [17.5, 146.8], [18, 146.9]
    ],
    P10: [
      [0, 46.8], [0.5, 53.5], [1, 71.5], [1.5, 77.8], [2, 82.9], [2.5, 86.9],
      [3, 89.8], [3.5, 92.6], [4, 95.1], [4.5, 97.6], [5, 99.9], [5.5, 102.2],
      [6, 104.5], [6.5, 106.9], [7, 109.2], [7.5, 111.6], [8, 114.0], [8.5, 116.4],
      [9, 118.9], [9.5, 121.4], [10, 124.0], [10.5, 126.6], [11, 129.4], [11.5, 132.3],
      [12, 135.4], [12.5, 138.6], [13, 141.7], [13.5, 144.5], [14, 146.9], [14.5, 148.9],
      [15, 150.4], [15.5, 151.5], [16, 152.2], [16.5, 152.7], [17, 153.0], [17.5, 153.2], [18, 153.3]
    ],
    P25: [
      [0, 48.2], [0.5, 55.2], [1, 73.7], [1.5, 80.2], [2, 85.4], [2.5, 89.6],
      [3, 92.6], [3.5, 95.6], [4, 98.2], [4.5, 100.8], [5, 103.2], [5.5, 105.7],
      [6, 108.1], [6.5, 110.6], [7, 113.1], [7.5, 115.7], [8, 118.3], [8.5, 120.9],
      [9, 123.6], [9.5, 126.4], [10, 129.2], [10.5, 132.2], [11, 135.3], [11.5, 138.5],
      [12, 141.9], [12.5, 145.3], [13, 148.7], [13.5, 151.7], [14, 154.3], [14.5, 156.4],
      [15, 158.0], [15.5, 159.1], [16, 159.8], [16.5, 160.3], [17, 160.6], [17.5, 160.8], [18, 160.9]
    ],
    P50: [
      [0, 49.1], [0.5, 56.2], [1, 75.0], [1.5, 81.7], [2, 87.0], [2.5, 91.3],
      [3, 94.4], [3.5, 97.5], [4, 100.3], [4.5, 103.0], [5, 105.6], [5.5, 108.1],
      [6, 110.7], [6.5, 113.4], [7, 116.0], [7.5, 118.8], [8, 121.6], [8.5, 124.4],
      [9, 127.3], [9.5, 130.3], [10, 133.4], [10.5, 136.6], [11, 140.0], [11.5, 143.5],
      [12, 147.2], [12.5, 150.9], [13, 154.4], [13.5, 157.5], [14, 160.1], [14.5, 162.1],
      [15, 163.6], [15.5, 164.6], [16, 165.2], [16.5, 165.6], [17, 165.8], [17.5, 165.9], [18, 166.0]
    ],
    P75: [
      [0, 50.0], [0.5, 57.2], [1, 76.3], [1.5, 83.2], [2, 88.6], [2.5, 93.0],
      [3, 96.2], [3.5, 99.4], [4, 102.3], [4.5, 105.1], [5, 107.9], [5.5, 110.6],
      [6, 113.3], [6.5, 116.1], [7, 118.9], [7.5, 121.8], [8, 124.8], [8.5, 127.8],
      [9, 130.9], [9.5, 134.1], [10, 137.4], [10.5, 140.9], [11, 144.5], [11.5, 148.4],
      [12, 152.4], [12.5, 156.4], [13, 160.1], [13.5, 163.3], [14, 165.9], [14.5, 167.8],
      [15, 169.2], [15.5, 170.1], [16, 170.6], [16.5, 170.9], [17, 171.1], [17.5, 171.2], [18, 171.2]
    ],
    P90: [
      [0, 51.1], [0.5, 58.4], [1, 77.8], [1.5, 84.9], [2, 90.5], [2.5, 95.0],
      [3, 98.4], [3.5, 101.7], [4, 104.7], [4.5, 107.6], [5, 110.5], [5.5, 113.3],
      [6, 116.2], [6.5, 119.2], [7, 122.1], [7.5, 125.2], [8, 128.3], [8.5, 131.5],
      [9, 134.8], [9.5, 138.2], [10, 141.7], [10.5, 145.4], [11, 149.3], [11.5, 153.4],
      [12, 157.6], [12.5, 161.7], [13, 165.5], [13.5, 168.8], [14, 171.4], [14.5, 173.3],
      [15, 174.5], [15.5, 175.3], [16, 175.7], [16.5, 176.0], [17, 176.1], [17.5, 176.2], [18, 176.2]
    ],
    P97: [
      [0, 52.7], [0.5, 60.1], [1, 79.8], [1.5, 87.1], [2, 92.9], [2.5, 97.5],
      [3, 101.1], [3.5, 104.5], [4, 107.6], [4.5, 110.7], [5, 113.6], [5.5, 116.6],
      [6, 119.6], [6.5, 122.7], [7, 125.8], [7.5, 129.0], [8, 132.3], [8.5, 135.7],
      [9, 139.2], [9.5, 142.8], [10, 146.6], [10.5, 150.5], [11, 154.7], [11.5, 159.0],
      [12, 163.4], [12.5, 167.7], [13, 171.6], [13.5, 174.9], [14, 177.5], [14.5, 179.3],
      [15, 180.5], [15.5, 181.2], [16, 181.6], [16.5, 181.8], [17, 181.9], [17.5, 181.9], [18, 182.0]
    ]
  };

  // WHO 2006-2015 Weight Percentile Data (kg) for girls 0-18 years
  const weightPercentiles: PercentileData = {
    P3: [
      [0, 2.4], [0.5, 3.6], [1, 6.9], [1.5, 8.5], [2, 9.9], [2.5, 10.8],
      [3, 11.6], [3.5, 12.3], [4, 12.9], [4.5, 13.5], [5, 14.1], [5.5, 14.7],
      [6, 15.3], [6.5, 15.9], [7, 16.6], [7.5, 17.3], [8, 18.1], [8.5, 18.9],
      [9, 19.8], [9.5, 20.8], [10, 21.9], [10.5, 23.1], [11, 24.4], [11.5, 25.9],
      [12, 27.6], [12.5, 29.5], [13, 31.5], [13.5, 33.6], [14, 35.6], [14.5, 37.6],
      [15, 39.4], [15.5, 40.9], [16, 42.1], [16.5, 43.1], [17, 43.8], [17.5, 44.4], [18, 44.7]
    ],
    P10: [
      [0, 2.6], [0.5, 3.9], [1, 7.4], [1.5, 9.2], [2, 10.6], [2.5, 11.7],
      [3, 12.5], [3.5, 13.3], [4, 14.0], [4.5, 14.7], [5, 15.3], [5.5, 16.0],
      [6, 16.7], [6.5, 17.4], [7, 18.2], [7.5, 19.1], [8, 20.0], [8.5, 20.9],
      [9, 22.0], [9.5, 23.1], [10, 24.4], [10.5, 25.8], [11, 27.4], [11.5, 29.1],
      [12, 31.1], [12.5, 33.2], [13, 35.5], [13.5, 37.9], [14, 40.3], [14.5, 42.6],
      [15, 44.7], [15.5, 46.5], [16, 48.0], [16.5, 49.1], [17, 50.0], [17.5, 50.6], [18, 51.0]
    ],
    P25: [
      [0, 2.8], [0.5, 4.2], [1, 8.2], [1.5, 10.2], [2, 11.8], [2.5, 13.0],
      [3, 13.9], [3.5, 14.8], [4, 15.6], [4.5, 16.3], [5, 17.1], [5.5, 17.9],
      [6, 18.7], [6.5, 19.6], [7, 20.5], [7.5, 21.5], [8, 22.6], [8.5, 23.8],
      [9, 25.0], [9.5, 26.4], [10, 28.0], [10.5, 29.7], [11, 31.6], [11.5, 33.7],
      [12, 36.0], [12.5, 38.6], [13, 41.3], [13.5, 44.0], [14, 46.7], [14.5, 49.2],
      [15, 51.4], [15.5, 53.3], [16, 54.8], [16.5, 55.9], [17, 56.7], [17.5, 57.3], [18, 57.7]
    ],
    P50: [
      [0, 3.2], [0.5, 4.8], [1, 9.0], [1.5, 11.2], [2, 12.9], [2.5, 14.2],
      [3, 15.2], [3.5, 16.2], [4, 17.1], [4.5, 18.0], [5, 18.9], [5.5, 19.8],
      [6, 20.7], [6.5, 21.7], [7, 22.8], [7.5, 23.9], [8, 25.2], [8.5, 26.5],
      [9, 28.0], [9.5, 29.6], [10, 31.4], [10.5, 33.4], [11, 35.6], [11.5, 38.0],
      [12, 40.7], [12.5, 43.6], [13, 46.6], [13.5, 49.6], [14, 52.5], [14.5, 55.1],
      [15, 57.3], [15.5, 59.1], [16, 60.4], [16.5, 61.3], [17, 61.9], [17.5, 62.3], [18, 62.6]
    ],
    P75: [
      [0, 3.5], [0.5, 5.4], [1, 9.9], [1.5, 12.4], [2, 14.3], [2.5, 15.8],
      [3, 17.0], [3.5, 18.0], [4, 19.0], [4.5, 20.0], [5, 21.0], [5.5, 22.0],
      [6, 23.1], [6.5, 24.2], [7, 25.4], [7.5, 26.7], [8, 28.1], [8.5, 29.6],
      [9, 31.3], [9.5, 33.2], [10, 35.2], [10.5, 37.4], [11, 39.9], [11.5, 42.6],
      [12, 45.6], [12.5, 48.9], [13, 52.3], [13.5, 55.7], [14, 58.9], [14.5, 61.8],
      [15, 64.2], [15.5, 66.2], [16, 67.6], [16.5, 68.6], [17, 69.3], [17.5, 69.7], [18, 70.0]
    ],
    P90: [
      [0, 3.9], [0.5, 6.1], [1, 11.0], [1.5, 13.8], [2, 16.0], [2.5, 17.7],
      [3, 19.1], [3.5, 20.3], [4, 21.5], [4.5, 22.6], [5, 23.7], [5.5, 24.9],
      [6, 26.1], [6.5, 27.4], [7, 28.8], [7.5, 30.3], [8, 31.9], [8.5, 33.7],
      [9, 35.6], [9.5, 37.7], [10, 40.0], [10.5, 42.5], [11, 45.3], [11.5, 48.4],
      [12, 51.8], [12.5, 55.5], [13, 59.3], [13.5, 63.1], [14, 66.7], [14.5, 69.9],
      [15, 72.6], [15.5, 74.7], [16, 76.3], [16.5, 77.4], [17, 78.2], [17.5, 78.7], [18, 79.0]
    ],
    P97: [
      [0, 4.2], [0.5, 6.6], [1, 11.8], [1.5, 14.8], [2, 17.2], [2.5, 19.1],
      [3, 20.7], [3.5, 22.1], [4, 23.4], [4.5, 24.7], [5, 26.0], [5.5, 27.3],
      [6, 28.7], [6.5, 30.2], [7, 31.8], [7.5, 33.5], [8, 35.4], [8.5, 37.4],
      [9, 39.6], [9.5, 42.0], [10, 44.6], [10.5, 47.5], [11, 50.7], [11.5, 54.2],
      [12, 58.1], [12.5, 62.3], [13, 66.6], [13.5, 70.8], [14, 74.8], [14.5, 78.3],
      [15, 81.2], [15.5, 83.5], [16, 85.2], [16.5, 86.4], [17, 87.2], [17.5, 87.7], [18, 88.0]
    ]
  }

  const initChart = () => {
    if (!chartRef.current) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.dispose();
    }

    const chart = echarts.init(chartRef.current);
    chartInstanceRef.current = chart;

    // Calculate BMI values from patient data for the mini BMI graph
    const patientBMI: number[][] = [];
    if (patientInfo.heightData.length > 0 && patientInfo.weightData.length > 0) {
      const heightMap = new Map(patientInfo.heightData.map(d => [d.age, d.value]));
      const weightMap = new Map(patientInfo.weightData.map(d => [d.age, d.value]));

      patientInfo.heightData.forEach(heightPoint => {
        const weight = weightMap.get(heightPoint.age);
        if (weight && heightPoint.value > 0) {
          const heightInMeters = heightPoint.value / 100;
          const bmi = weight / (heightInMeters * heightInMeters);
          patientBMI.push([heightPoint.age, bmi]);
        }
      });
    }

    const option: echarts.EChartsOption = {
      backgroundColor: '#FDE8F4',
      title: {
        text: `Pateint Name:${patientInfo?.name} `,
        subtext: `DOB:${patientInfo?.dob}`,
        left: 'center',
        top: 10,
        textStyle: {
          fontSize: 18,
          fontWeight: 'bold',
          color: '#8B2252'
        }
      },
      grid: {
        left: 30,
        right: 40,
        top: 60,
        bottom: 40,
        backgroundColor: '#FFFEF0',
        borderColor: '#8B2252',
        borderWidth: 2,
        containLabel: true
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          label: {
            backgroundColor: '#8B2252'
          }
        },
        formatter: (params: any) => {
          const age = params[0].value[0];
          // Section 1: Patient's Actual Height and Weight from series
          const patientHeight = params.find((p: any) => p.seriesName === 'Patient Height');
          const patientWeight = params.find((p: any) => p.seriesName === 'Patient Weight');

          let result = `<div style="padding: 4px; border-bottom: 1px solid #ddd;">`;
          result += `<strong style="color: #8B2252; font-size: 13px;">Patient Age at ${age} years</strong><br/>`;
          if (patientHeight) {
            result += `<span style="font-size: 11px;">Height: <strong>${patientHeight.value[1]} cm</strong></span><br/>`;
          }
          if (patientWeight) {
            result += `<span style="font-size: 11px;">Weight: <strong>${patientWeight.value[1]} kg</strong></span>`;
          }
          if (!patientHeight && !patientWeight) {
            result += `<span style="font-size: 11px; color: #999;">No patient data at this age</span>`;
          }
          result += `</div>`;

          // Section 2: Height Percentiles
          const heightParams = params.filter((p: any) => p.seriesName.includes('Height') && !p.seriesName.includes('Patient'));
          if (heightParams.length > 0) {
            result += `<div style="padding: 4px; border-bottom: 1px solid #ddd;">`;
            result += `<strong style="color: #8B2252; font-size: 12px;">Height Percentiles (cm)</strong><br/>`;
            heightParams.forEach((param: any) => {
              const marker = param.marker;
              result += `<span style="font-size: 11px;">${marker} ${param.seriesName}: ${param.value[1]} cm</span><br/>`;
            });
            result += `</div>`;
          }

          // Section 3: Weight Percentiles
          const weightParams = params.filter((p: any) => p.seriesName.includes('Weight') && !p.seriesName.includes('Patient'));
          if (weightParams.length > 0) {
            result += `<div style="padding: 4px;">`;
            result += `<strong style="color: #8B2252; font-size: 12px;">Weight Percentiles (kg)</strong><br/>`;
            weightParams.forEach((param: any) => {
              const marker = param.marker;
              result += `<span style="font-size: 11px;">${marker} ${param.seriesName}: ${param.value[1]} kg</span><br/>`;
            });
            result += `</div>`;
          }

          return result;
        }
      },
      legend: {
        data: [],
        bottom: 10,
        textStyle: {
          fontSize: 11
        }
      },
      xAxis: {
        type: 'value',
        name: 'AGE (Years)',
        nameLocation: 'middle',
        nameGap: 35,
        nameTextStyle: {
          fontSize: 14,
          fontWeight: 'bold',
          color: '#8B2252'
        },
        min: 0,
        max: 18,
        interval: 0.5,
        splitLine: {
          show: true,
          lineStyle: {
            color: '#e0e0e0',
            type: 'solid'
          }
        },
        axisLabel: {
          formatter: (value: number) => {
            if (value === 0) return '0';
            if (value === Math.floor(value)) return value.toString();
            // For .5 values, show as .6 (e.g., 0.5 -> 0.6, 1.5 -> 1.6)
            return (Math.floor(value) + 0.6).toFixed(1);
          },
          color: '#333'
        },
        axisLine: {
          lineStyle: {
            color: '#8B2252'
          }
        }
      },
      yAxis: [
        {
          type: 'value',
          name: 'KG / CM',
          nameLocation: 'middle',
          nameGap: 32,
          nameTextStyle: {
            fontSize: 16,
            fontWeight: 'bold',
            color: '#8B2252'
          },
          min: 0,
          max: 200,
          interval: 5,
          splitLine: {
            show: true,
            lineStyle: {
              color: '#d0d0d0',
              type: 'solid',
              width: 0.5
            }
          },
          axisLabel: {
            color: '#333',
            fontSize: 10,
            lineHeight: 36,
            margin: 12
          },
          axisLine: {
            show: true,
            lineStyle: {
              color: '#8B2252',
              width: 2
            }
          },
          axisTick: {
            show: true,
            length: 6
          }
        },
        {
          type: 'value',
          name: 'STATURE',
          nameLocation: 'middle',
          nameRotate: 270,
          nameGap: 20,
          nameTextStyle: {
            fontSize: 16,
            fontWeight: 'bold',
            color: '#8B2252'
          },
          min: 0,
          max: 200,
          interval: 10,
          show: true,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { show: false },
          splitLine: { show: false }
        }
      ],
      series: [
        // Height Percentile Lines
        {
          name: 'Height P3',
          type: 'line',
          data: heightPercentiles.P3,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '3',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Height P10',
          type: 'line',
          data: heightPercentiles.P10,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '10',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Height P25',
          type: 'line',
          data: heightPercentiles.P25,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '25',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Height P50',
          type: 'line',
          data: heightPercentiles.P50,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2.5, color: '#000' },
          endLabel: {
            show: true,
            formatter: '50',
            color: '#000',
            fontSize: 11,
            fontWeight: 'bold',
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Height P75',
          type: 'line',
          data: heightPercentiles.P75,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '75',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Height P90',
          type: 'line',
          data: heightPercentiles.P90,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '90',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Height P97',
          type: 'line',
          data: heightPercentiles.P97,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '97',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        // Weight Percentile Lines
        {
          name: 'Weight P3',
          type: 'line',
          data: weightPercentiles.P3,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '3',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Weight P10',
          type: 'line',
          data: weightPercentiles.P10,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '10',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Weight P25',
          type: 'line',
          data: weightPercentiles.P25,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '25',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Weight P50',
          type: 'line',
          data: weightPercentiles.P50,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2.5, color: '#000' },
          endLabel: {
            show: true,
            formatter: '50',
            color: '#000',
            fontSize: 11,
            fontWeight: 'bold',
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Weight P75',
          type: 'line',
          data: weightPercentiles.P75,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '75',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Weight P90',
          type: 'line',
          data: weightPercentiles.P90,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '90',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        {
          name: 'Weight P97',
          type: 'line',
          data: weightPercentiles.P97,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '97',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif',
            distance: 10
          }
        },
        // Patient Data
        {
          name: 'Patient Height',
          type: 'scatter',
          data: patientInfo.heightData.map(d => [d.age, d.value]),
          symbolSize: 10,
          itemStyle: {
            color: '#E74C3C',
            borderColor: '#000',
            borderWidth: 2
          },
          z: 10
        },
        {
          name: 'Patient Weight',
          type: 'scatter',
          data: patientInfo.weightData.map(d => [d.age, d.value]),
          symbolSize: 10,
          itemStyle: {
            color: '#8B2252',
            borderColor: '#000',
            borderWidth: 1
          },
          z: 10
        }
      ]
    };

    chart.setOption(option);

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  };

  useEffect(() => {
    initChart();

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
      }
    };
  }, [patientInfo]);
  useEffect(() => {
    // guard: if nothing usable came, do nothing
    if (!data && !patientDetails) return;

    setPatientInfo((prev) => ({
      name: patientDetails?.patientName ?? prev.name ?? '',
      dob: patientDetails?.patientDob ?? prev.dob ?? '',
      heightData:
        Array.isArray(data?.heightData) && data!.heightData.length > 0
          ? data!.heightData
          : prev.heightData ?? [],
      weightData:
        Array.isArray(data?.weightData) && data!.weightData.length > 0
          ? data!.weightData
          : prev.weightData ?? [],
    }));
  }, [data, patientDetails]);



  return (
    <div style={{
      width: '100%',
      minHeight: '100vh',
      padding: '20px',
      fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
      backgroundColor: '#f5f5f5'
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
      }}>


        <div
          ref={chartRef}
          style={{
            width: '100%',
            height: '1000px',
            border: '3px solid #8B2252',
            borderRadius: '8px',
            margin: '20px 0'
          }}
        />

      </div>
    </div>
  );
};

export default WHOGrowthChartGirls;