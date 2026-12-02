
function h = fir_bpf(N, f1, f2, fs, window_name, beta)
% FIR_BPF: Thiet ke bo loc FIR thong dai
%
% Inputs:
%   N           : So he so loc (so le)
%   f1          : Tan so bien duoi (Hz)
%   f2          : Tan so bien tren (Hz)
%   fs          : Tan so lay mau (Hz)
%   window_name : Ten cua so
%   beta        : Tham so Kaiser
%
% Output:
%   h           : He so bo loc FIR

    if nargin < 6
        beta = 8.6;
    end

    % Kiem tra tham so
    validateattributes(N, {'numeric'}, ...
        {'scalar','finite','integer','odd','>=',3});

    validateattributes(fs, {'numeric'}, ...
        {'scalar','real','finite','positive'});

    validateattributes(f1, {'numeric'}, ...
        {'scalar','real','finite','>',0,'<',fs/2});

    validateattributes(f2, {'numeric'}, ...
        {'scalar','real','finite','>',f1,'<',fs/2});

    % Chi so mau
    n = 0:N-1;

    % Tam dap ung xung
    alpha = (N-1)/2;

    m = n-alpha;

    % Tan so goc
    w1 = 2*pi*f1/fs;
    w2 = 2*pi*f2/fs;

    % Dap ung xung ly tuong
    hd = zeros(1,N);

    for k = 1:N

        if m(k) == 0
            hd(k) = (w2-w1)/pi;
        else
            hd(k) = (sin(w2*m(k))-sin(w1*m(k))) ...
                    /(pi*m(k));
        end

    end

    % Tao cua so
    w = get_window(window_name,N,beta);

    % Ap dung phuong phap cua so
    h = hd.*w;

    % Tan so trung tam cua dai thong
    fc_center = (f1+f2)/2;

    wc = 2*pi*fc_center/fs;

    % Chuan hoa gain tai tan so trung tam bang 1
    gain = abs(sum(h .* exp(-1j*wc*n)));

    if gain < 1e-12
        error('Khong the chuan hoa gain tai tan so trung tam.');
    end

    h = h/gain;

end
