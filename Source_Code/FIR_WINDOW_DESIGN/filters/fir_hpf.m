function h = fir_hpf(N, fc, fs, window_name, beta)
% FIR_HPF: Thiet ke bo loc FIR thong cao
%
% Inputs:
%   N           : So he so loc (so le)
%   fc          : Tan so cat (Hz)
%   fs          : Tan so lay mau (Hz)
%   window_name : Ten cua so
%   beta        : Tham so Kaiser
%
% Output:
%   h           : He so bo loc FIR

    if nargin < 5
        beta = 8.6;
    end

    % Kiem tra tham so
    validateattributes(N, {'numeric'}, ...
        {'scalar','finite','integer','odd','>=',3});

    validateattributes(fs, {'numeric'}, ...
        {'scalar','real','finite','positive'});

    validateattributes(fc, {'numeric'}, ...
        {'scalar','real','finite','>',0,'<',fs/2});

    % Tao bo loc thong thap ly tuong
    h_lpf = fir_lpf(N, fc, fs, window_name, beta);

    % Tao xung don vi tai tam
    delta = zeros(1,N);

    center = (N+1)/2;

    delta(center) = 1;

    % Dao pho
    h = delta - h_lpf;

    % Chuan hoa gain tai Nyquist bang 1
    n = 0:N-1;

    gain = abs(sum(h .* (-1).^n));

    if gain < 1e-12
        error('Khong the chuan hoa gain tai Nyquist.');
    end

    h = h/gain;

end
