clc;
clear;
close all;

%% 1. THONG SO THIET KE

N = 51;
fs = 10000;

fc = 2000;

f1 = 1000;
f2 = 3000;

beta = 8.6;

%% 2. CHON CUA SO CAN KIEM THU

window_name = 'kaiser';

%% 3. THIET KE 3 BO LOC

h_lpf = fir_lpf(N,fc,fs,window_name,beta);

h_hpf = fir_hpf(N,fc,fs,window_name,beta);

h_bpf = fir_bpf(N,f1,f2,fs,window_name,beta);

%% 4. TINH DAP UNG TAN SO

[H_lpf,f] = freqz(h_lpf,1,8192,fs);

[H_hpf,~] = freqz(h_hpf,1,8192,fs);

[H_bpf,~] = freqz(h_bpf,1,8192,fs);

%% 5. DOI SANG dB

LPF_dB = 20*log10(max(abs(H_lpf),1e-12));

HPF_dB = 20*log10(max(abs(H_hpf),1e-12));

BPF_dB = 20*log10(max(abs(H_bpf),1e-12));

%% 6. VE DO THI

figure('Name','FIR Filter Test');

subplot(3,1,1);

plot(f,LPF_dB,'LineWidth',1.2);

grid on;

title(['LPF - ',window_name]);

xlabel('Frequency (Hz)');
ylabel('Magnitude (dB)');

ylim([-100 5]);

subplot(3,1,2);

plot(f,HPF_dB,'LineWidth',1.2);

grid on;

title(['HPF - ',window_name]);

xlabel('Frequency (Hz)');
ylabel('Magnitude (dB)');

ylim([-100 5]);

subplot(3,1,3);

plot(f,BPF_dB,'LineWidth',1.2);

grid on;

title(['BPF - ',window_name]);

xlabel('Frequency (Hz)');
ylabel('Magnitude (dB)');

ylim([-100 5]);

sgtitle(['FIR Window: ',window_name]);