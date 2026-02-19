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
  P15: number[][];
  P50: number[][];
  P85: number[][];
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

const WHOGrowthChart: React.FC<WHOGrowthChartProps> = ({
  data,
  patientDetails,
}) => {
  console.log('yeterstsfpoiuytrewsdfghjkgfds', data)
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);
  const [patientInfo, setPatientInfo] = useState<PatientInfo>({
    name: '',
    dob: '',
    heightData: [],
    weightData: []
  });
  // WHO 2006-2015 Height Percentile Data (cm) for boys 0-18 years
  const heightPercentiles: PercentileData = {
    P3: [
      [0, 46.3], [0.5, 52.7], [1, 71.3], [1.5, 77.5], [2, 82.5], [2.5, 86.5],
      [3, 89.6], [3.5, 92.4], [4, 95.0], [4.5, 97.4], [5, 99.9], [5.5, 102.2],
      [6, 104.6], [6.5, 106.9], [7, 109.2], [7.5, 111.5], [8, 113.8], [8.5, 116.1],
      [9, 118.4], [9.5, 120.7], [10, 123.0], [10.5, 125.4], [11, 127.8], [11.5, 130.3],
      [12, 132.9], [12.5, 135.7], [13, 138.7], [13.5, 141.8], [14, 145.0], [14.5, 148.1],
      [15, 150.9], [15.5, 153.3], [16, 155.3], [16.5, 156.9], [17, 158.1], [17.5, 158.9], [18, 159.5]
    ],
    P15: [
      [0, 48.0], [0.5, 54.6], [1, 73.6], [1.5, 80.0], [2, 85.1], [2.5, 89.2],
      [3, 92.4], [3.5, 95.3], [4, 98.0], [4.5, 100.5], [5, 103.1], [5.5, 105.5],
      [6, 108.0], [6.5, 110.4], [7, 112.8], [7.5, 115.2], [8, 117.6], [8.5, 120.0],
      [9, 122.5], [9.5, 124.9], [10, 127.4], [10.5, 130.0], [11, 132.7], [11.5, 135.5],
      [12, 138.4], [12.5, 141.5], [13, 144.7], [13.5, 148.1], [14, 151.5], [14.5, 154.7],
      [15, 157.6], [15.5, 160.1], [16, 162.1], [16.5, 163.7], [17, 164.9], [17.5, 165.7], [18, 166.3]
    ],
    P50: [
      [0, 49.9], [0.5, 56.7], [1, 76.1], [1.5, 82.8], [2, 88.0], [2.5, 92.3],
      [3, 95.5], [3.5, 98.6], [4, 101.4], [4.5, 104.0], [5, 106.7], [5.5, 109.2],
      [6, 111.8], [6.5, 114.4], [7, 117.0], [7.5, 119.6], [8, 122.2], [8.5, 124.8],
      [9, 127.5], [9.5, 130.2], [10, 132.9], [10.5, 135.7], [11, 138.6], [11.5, 141.7],
      [12, 144.9], [12.5, 148.3], [13, 151.8], [13.5, 155.5], [14, 159.2], [14.5, 162.7],
      [15, 165.8], [15.5, 168.3], [16, 170.3], [16.5, 171.8], [17, 172.9], [17.5, 173.6], [18, 174.0]
    ],
    P85: [
      [0, 51.8], [0.5, 58.8], [1, 78.6], [1.5, 85.6], [2, 90.9], [2.5, 95.3],
      [3, 98.7], [3.5, 101.9], [4, 104.7], [4.5, 107.4], [5, 110.2], [5.5, 112.8],
      [6, 115.5], [6.5, 118.3], [7, 121.1], [7.5, 123.9], [8, 126.7], [8.5, 129.6],
      [9, 132.5], [9.5, 135.4], [10, 138.4], [10.5, 141.5], [11, 144.7], [11.5, 148.0],
      [12, 151.5], [12.5, 155.2], [13, 159.0], [13.5, 162.9], [14, 166.8], [14.5, 170.5],
      [15, 173.8], [15.5, 176.4], [16, 178.4], [16.5, 179.8], [17, 180.7], [17.5, 181.3], [18, 181.7]
    ],
    P97: [
      [0, 53.5], [0.5, 60.8], [1, 81.0], [1.5, 88.3], [2, 93.9], [2.5, 98.4],
      [3, 101.9], [3.5, 105.2], [4, 108.1], [4.5, 110.9], [5, 113.8], [5.5, 116.5],
      [6, 119.3], [6.5, 122.2], [7, 125.1], [7.5, 128.1], [8, 131.1], [8.5, 134.1],
      [9, 137.2], [9.5, 140.3], [10, 143.5], [10.5, 146.8], [11, 150.2], [11.5, 153.8],
      [12, 157.6], [12.5, 161.6], [13, 165.7], [13.5, 169.8], [14, 173.9], [14.5, 177.7],
      [15, 181.0], [15.5, 183.7], [16, 185.7], [16.5, 187.1], [17, 188.0], [17.5, 188.5], [18, 188.8]
    ]
  };

  // WHO 2006-2015 Weight Percentile Data (kg) for boys 0-18 years
  const weightPercentiles: PercentileData = {
    P3: [
      [0, 2.5], [0.5, 3.9], [1, 7.7], [1.5, 9.6], [2, 10.8], [2.5, 11.7],
      [3, 12.5], [3.5, 13.1], [4, 13.7], [4.5, 14.3], [5, 14.9], [5.5, 15.4],
      [6, 16.0], [6.5, 16.6], [7, 17.2], [7.5, 17.9], [8, 18.6], [8.5, 19.4],
      [9, 20.3], [9.5, 21.2], [10, 22.2], [10.5, 23.3], [11, 24.5], [11.5, 25.9],
      [12, 27.4], [12.5, 29.1], [13, 30.9], [13.5, 32.9], [14, 35.0], [14.5, 37.2],
      [15, 39.4], [15.5, 41.5], [16, 43.4], [16.5, 45.0], [17, 46.4], [17.5, 47.5], [18, 48.3]
    ],
    P15: [
      [0, 2.8], [0.5, 4.4], [1, 8.6], [1.5, 10.6], [2, 11.9], [2.5, 12.9],
      [3, 13.7], [3.5, 14.5], [4, 15.2], [4.5, 15.8], [5, 16.5], [5.5, 17.1],
      [6, 17.8], [6.5, 18.5], [7, 19.2], [7.5, 20.0], [8, 20.8], [8.5, 21.7],
      [9, 22.7], [9.5, 23.7], [10, 24.8], [10.5, 26.0], [11, 27.4], [11.5, 28.9],
      [12, 30.6], [12.5, 32.5], [13, 34.5], [13.5, 36.7], [14, 39.0], [14.5, 41.4],
      [15, 43.8], [15.5, 46.1], [16, 48.2], [16.5, 49.9], [17, 51.4], [17.5, 52.6], [18, 53.5]
    ],
    P50: [
      [0, 3.3], [0.5, 5.3], [1, 9.6], [1.5, 11.8], [2, 13.2], [2.5, 14.3],
      [3, 15.3], [3.5, 16.1], [4, 16.9], [4.5, 17.7], [5, 18.5], [5.5, 19.3],
      [6, 20.1], [6.5, 20.9], [7, 21.8], [7.5, 22.7], [8, 23.7], [8.5, 24.7],
      [9, 25.8], [9.5, 27.0], [10, 28.3], [10.5, 29.7], [11, 31.3], [11.5, 33.1],
      [12, 35.1], [12.5, 37.3], [13, 39.7], [13.5, 42.3], [14, 45.1], [14.5, 48.0],
      [15, 50.8], [15.5, 53.5], [16, 55.9], [16.5, 57.9], [17, 59.5], [17.5, 60.8], [18, 61.7]
    ],
    P85: [
      [0, 3.9], [0.5, 6.2], [1, 10.8], [1.5, 13.2], [2, 14.8], [2.5, 16.1],
      [3, 17.1], [3.5, 18.1], [4, 19.0], [4.5, 19.9], [5, 20.8], [5.5, 21.7],
      [6, 22.6], [6.5, 23.6], [7, 24.6], [7.5, 25.7], [8, 26.8], [8.5, 28.0],
      [9, 29.3], [9.5, 30.7], [10, 32.2], [10.5, 33.9], [11, 35.7], [11.5, 37.7],
      [12, 40.0], [12.5, 42.5], [13, 45.2], [13.5, 48.2], [14, 51.3], [14.5, 54.6],
      [15, 57.8], [15.5, 60.9], [16, 63.6], [16.5, 65.9], [17, 67.7], [17.5, 69.2], [18, 70.2]
    ],
    P97: [
      [0, 4.4], [0.5, 7.1], [1, 12.0], [1.5, 14.7], [2, 16.5], [2.5, 17.9],
      [3, 19.1], [3.5, 20.2], [4, 21.3], [4.5, 22.3], [5, 23.3], [5.5, 24.3],
      [6, 25.4], [6.5, 26.5], [7, 27.6], [7.5, 28.8], [8, 30.1], [8.5, 31.5],
      [9, 33.0], [9.5, 34.6], [10, 36.3], [10.5, 38.2], [11, 40.3], [11.5, 42.6],
      [12, 45.2], [12.5, 48.1], [13, 51.2], [13.5, 54.6], [14, 58.2], [14.5, 61.9],
      [15, 65.5], [15.5, 69.0], [16, 72.0], [16.5, 74.6], [17, 76.6], [17.5, 78.2], [18, 79.3]
    ]
  };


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
      backgroundColor: '#E8F4F8',
      title: {
        text: `Pateint Name:${patientInfo?.name} `,
        subtext: `DOB:${patientInfo?.dob}`,
        left: 'center',
        top: 10, textStyle: {
          fontSize: 18,
          fontWeight: 'bold',
          color: '#1b6a52'
        }
      },
      grid: {
        left: 30,
        right: 40,
        top: 60,
        bottom: 40,
        backgroundColor: '#FFFEF0',
        borderColor: '#1b6a52',
        borderWidth: 2,
        containLabel: true
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          label: {
            backgroundColor: '#1b6a52'
          }
        },
        formatter: (params: any) => {
          const age = params[0].value[0];
          // Section 1: Patient's Actual Height and Weight from series
          const patientHeight = params.find((p: any) => p.seriesName === 'Patient Height');
          const patientWeight = params.find((p: any) => p.seriesName === 'Patient Weight');

          let result = `<div style="padding: 4px; border-bottom: 1px solid #ddd;">`;
          result += `<strong style="color: #1b6a52; font-size: 13px;">Patient Age at ${age} years</strong><br/>`;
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
            result += `<strong style="color: #1b6a52; font-size: 12px;">Height Percentiles (cm)</strong><br/>`;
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
            result += `<strong style="color: #1b6a52; font-size: 12px;">Weight Percentiles (kg)</strong><br/>`;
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
          color: '#1b6a52'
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
            color: '#1b6a52'
          }
        }
      },
      yAxis: [
        {
          type: 'value',
          name: 'KG / CM',
          nameLocation: 'middle',
          nameGap: 35,
          nameTextStyle: {
            fontSize: 16,
            fontWeight: 'bold',
            color: '#1b6a52'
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
              color: '#1b6a52',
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
            color: '#1b6a52'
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
            formatter: '3rd',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
          }
        },
        {
          name: 'Height P15',
          type: 'line',
          data: heightPercentiles.P15,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '15th',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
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
            formatter: '50th',
            color: '#000',
            fontSize: 11,
            fontWeight: 'bold',
            fontFamily: 'Arial, sans-serif'
          }
        },
        {
          name: 'Height P85',
          type: 'line',
          data: heightPercentiles.P85,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '85th',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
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
            formatter: '97th',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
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
            formatter: '3rd',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
          }
        },
        {
          name: 'Weight P15',
          type: 'line',
          data: weightPercentiles.P15,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '15th',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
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
            formatter: '50th',
            color: '#000',
            fontSize: 11,
            fontWeight: 'bold',
            fontFamily: 'Arial, sans-serif'
          }
        },
        {
          name: 'Weight P85',
          type: 'line',
          data: weightPercentiles.P85,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 1.5, color: '#333' },
          endLabel: {
            show: true,
            formatter: '85th',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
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
            formatter: '97th',
            color: '#333',
            fontSize: 10,
            fontFamily: 'Arial, sans-serif'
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
            color: '#1b6a52',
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
            height: '1200px',
            border: '3px solid #1b6a52',
            borderRadius: '8px',
            margin: '20px 0'
          }}
        />

      </div>
    </div>
  );
};

export default WHOGrowthChart;
