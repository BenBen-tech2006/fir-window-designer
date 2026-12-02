
clc;
clear;
close all;

%% 0. KHOI TAO DUONG DAN PROJECT

% Thu muc chua file test_response.m
script_dir = fileparts(mfilename('fullpath'));

% Thu muc MATLAB: FIR_WINDOW_DESIGN
matlab_dir = fileparts(script_dir);

% Thu muc goc cua project
project_dir = fileparts(matlab_dir);

% Them cac thu muc MATLAB vao MATLAB Path
addpath(genpath(matlab_dir));


%% 1. THONG SO THIET KE

N = 51;
fs = 10000;

fc = 2000;
f1 = 1000;
f2 = 3000;

beta = 8.6;

NFFT = 16384;

ripple_limit_db = 1.0;
attenuation_min_db = 40.0;
transition_max_hz = 3000.0;

window_names = {
    'rectangular'
    'hamming'
    'hann'
    'blackman'
    'kaiser'
};

filter_names = {
    'LPF'
    'HPF'
    'BPF'
};


%% 2. KHOI TAO DU LIEU

num_windows = length(window_names);
num_filters = length(filter_names);

total = num_windows * num_filters;

Filter = cell(total,1);
Window = cell(total,1);

Ripple_dB = zeros(total,1);
Attenuation_dB = zeros(total,1);
Transition_Hz = zeros(total,1);

row = 0;


%% 3. THIET KE VA PHAN TICH 15 BO LOC

for i = 1:num_filters

    for j = 1:num_windows

        row = row + 1;

        current_filter = filter_names{i};
        current_window = window_names{j};

        % Thiet ke bo loc bang ham MATLAB goc
        switch current_filter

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

        % Dap ung tan so
        [H,f] = freqz(h,1,NFFT,fs);

        db = 20*log10(max(abs(H),1e-12));

        % Vung dai thong va dai chan
        guard = 2*fs/N;

        switch current_filter

            case 'LPF'

                pb = f <= fc-guard;
                sb = f >= fc+guard;

                tw = crossing_width(f,db,fc,'LPF');

            case 'HPF'

                pb = f >= fc+guard;
                sb = f <= fc-guard;

                tw = crossing_width(f,db,fc,'HPF');

            case 'BPF'

                g = min(guard,0.25*(f2-f1));

                pb = (f >= f1+g) & (f <= f2-g);
                sb = (f <= f1-g) | (f >= f2+g);

                tw1 = crossing_width(f,db,f1,'HPF');
                tw2 = crossing_width(f,db,f2,'LPF');

                tw = tw1 + tw2;

        end

        % Kiem tra vung do
        if ~any(pb) || ~any(sb)

            error('Vung do khong hop le: %s - %s',...
                current_filter,current_window);

        end

        % Tinh cac chi tieu
        ripple = max(db(pb))-min(db(pb));

        attenuation = -max(db(sb));

        % Luu ket qua
        Filter{row} = current_filter;
        Window{row} = current_window;

        Ripple_dB(row) = ripple;
        Attenuation_dB(row) = attenuation;
        Transition_Hz(row) = tw;

        fprintf('%s - %s: Ripple = %.4f dB, Attenuation = %.4f dB, Transition = %.4f Hz\n',...
            current_filter,current_window,...
            ripple,attenuation,tw);

    end

end


%% 4. XUAT FILE CSV VAO RESULT CUA PYTHON

% Duong dan:
% Project/FIR_PYTHON_VERSION/result/

results_dir = fullfile(...
    project_dir,...
    'FIR_PYTHON_VERSION',...
    'result');

% Tu dong tao thu muc neu chua ton tai
if ~exist(results_dir,'dir')
    mkdir(results_dir);
end

% Tao bang ket qua
T = table(Filter,Window,...
    Ripple_dB,Attenuation_dB,Transition_Hz);

% Duong dan file CSV
output_file = fullfile(results_dir,...
    'results_matlab.csv');

% Xuat CSV
writetable(T,output_file);

fprintf('\n====================================\n');
fprintf('DA HOAN THANH PHAN TICH 15 BO LOC\n');
fprintf('Da xuat file MATLAB CSV tai:\n');
fprintf('%s\n',output_file);
fprintf('====================================\n');


%% 5. HAM DO DO RONG DAI CHUYEN TIEP

function tw = crossing_width(f,db,edge,mode)

    if strcmp(mode,'HPF')

        a = find((f <= edge) & (db <= -40));
        b = find((f >= edge) & (db >= -1));

    else

        a = find((f <= edge) & (db >= -1));
        b = find((f >= edge) & (db <= -40));

    end

    if isempty(a) || isempty(b) || b(1) < a(end)

        tw = NaN;

    else

        tw = f(b(1))-f(a(end));

    end

end
