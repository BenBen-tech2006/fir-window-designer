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

% Danh sach 5 cua so
window_names = {
    'rectangular'
    'hamming'
    'hann'
    'blackman'
    'kaiser'
};

% Danh sach 3 bo loc
filter_names = {
    'LPF'
    'HPF'
    'BPF'
};

%% 2. KHOI TAO MA TRAN LUU HE SO

num_windows = length(window_names);
num_filters = length(filter_names);

H = cell(num_filters,num_windows);

%% 3. THIET KE 15 BO LOC

for i = 1:num_filters

    for j = 1:num_windows

        current_window = window_names{j};

        switch filter_names{i}

            case 'LPF'

                h = fir_lpf(N,fc,fs,...
                    current_window,beta);

            case 'HPF'

                h = fir_hpf(N,fc,fs,...
                    current_window,beta);

            case 'BPF'

                h = fir_bpf(N,f1,f2,fs,...
                    current_window,beta);

        end

        H{i,j} = h;

        fprintf('Da thiet ke: %s - %s\n',...
            filter_names{i},current_window);

    end

end

%% 4. VE DAP UNG TAN SO CUA 15 BO LOC

figure('Name','FIR Window Comparison',...
    'NumberTitle','off');

for i = 1:num_filters

    for j = 1:num_windows

        h = H{i,j};

        [response,f] = freqz(h,1,8192,fs);

        magnitude_dB = 20*log10(...
            max(abs(response),1e-12));

        subplot(num_filters,num_windows,...
            (i-1)*num_windows+j);

        plot(f,magnitude_dB,'LineWidth',1.1);

        grid on;

        xlim([0 fs/2]);
        ylim([-100 5]);

        title([filter_names{i},' - ',...
            window_names{j}]);

        xlabel('Frequency (Hz)');
        ylabel('Magnitude (dB)');

    end

end

sgtitle('Comparison of 3 FIR Filters with 5 Windows');

%% 5. THONG BAO HOAN THANH

fprintf('\n====================================\n');
fprintf('DA HOAN THANH KIEM THU 15 BO LOC FIR\n');
fprintf('Tong so bo loc: %d\n',...
    num_filters*num_windows);
fprintf('====================================\n');