
function w = blackman_window(N)

    if ~isscalar(N) || ~isfinite(N) || N < 2 || N ~= floor(N)
        error('N phai la so nguyen >= 2');
    end

    n = 0:N-1;

    w = 0.42 ...
        - 0.5*cos(2*pi*n/(N-1)) ...
        + 0.08*cos(4*pi*n/(N-1));

    % Dua gia tri hai dau ve 0 chinh xac
    w(1) = 0;
    w(end) = 0;

end
