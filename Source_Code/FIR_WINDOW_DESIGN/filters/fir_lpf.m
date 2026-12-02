function h = fir_lpf(N, fc, fs, window_name, beta)
% FIR_LPF: Thiet ke bo loc FIR thong thap
%
% Inputs:
%   N           : So he so loc (so le)
%   fc          : Tan so cat (Hz)
%   fs          : Tan so lay mau (Hz)
%   window_name : Ten cua so
%   beta        : Tham so Kaiser (tuy chon)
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

    % Chi so mau
    n = 0:N-1;

    % Tam cua dap ung xung
    alpha = (N-1)/2;

    m = n-alpha;

    % Tan so goc cat
    wc = 2*pi*fc/fs;

    % Dap ung xung ly tuong
    hd = zeros(1,N);

    for k = 1:N

        if m(k) == 0
            hd(k) = wc/pi;
        else
            hd(k) = sin(wc*m(k))/(pi*m(k));
        end

    end

    % Tao cua so
    w = get_window(window_name,N,beta);

    % Nhan dap ung xung voi cua so
    h = hd.*w;

    % Chuan hoa gain tai DC bang 1
    h = h/sum(h);

end
