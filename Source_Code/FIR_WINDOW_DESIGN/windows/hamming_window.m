function w = hamming_window(N)
% HAMMING_WINDOW
% Tao cua so Hamming

    if ~isscalar(N) || ~isfinite(N) || N < 2 || N ~= floor(N)
        error('N phai la so nguyen >= 2');
    end

    n = 0:N-1;

    w = 0.54 - 0.46*cos(2*pi*n/(N-1));

end
