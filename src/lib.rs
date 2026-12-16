// Pose channels: translation, Euler degrees, scale. Preserve multiple turns.
#[no_mangle]
pub extern "C" fn sample(a:f64,b:f64,start:f64,end:f64,time:f64,smooth:bool)->f64 {
    if end<=start { return a; }
    let t=((time-start)/(end-start)).clamp(0.,1.);
    let u=if smooth {t*t*(3.-2.*t)} else {t};
    a+(b-a)*u
}

#[no_mangle]
pub extern "C" fn adjust(channel:usize,value:f64,delta:f64)->f64 {
    match channel {
        0..=2 => (value+delta).clamp(-50.,50.),
        3..=5 => (value+delta).clamp(-3600.,3600.),
        6..=8 => (value+delta).clamp(0.05,20.),
        _ => value
    }
}

// Column-major model matrix, Euler order XYZ.
#[no_mangle]
pub extern "C" fn model(x:f64,y:f64,z:f64,rx:f64,ry:f64,rz:f64,sx:f64,sy:f64,sz:f64)->*const f64 {
    static mut MATRIX:[f64;16]=[0.;16];
    let (b,a)=rx.to_radians().sin_cos();
    let (d,c)=ry.to_radians().sin_cos();
    let (f,e)=rz.to_radians().sin_cos();
    // Single-threaded wasm. The caller copies the result before the next call.
    unsafe {
        MATRIX=[c*e*sx,(a*f+b*e*d)*sx,(b*f-a*e*d)*sx,0.,
            -c*f*sy,(a*e-b*f*d)*sy,(b*e+a*f*d)*sy,0.,
            d*sz,-b*c*sz,a*c*sz,0.,x,y,z,1.];
    }
    std::ptr::addr_of!(MATRIX).cast()
}

#[test]
fn motion(){
    assert_eq!(sample(0.,720.,0.,60.,30.,false),360.);
    assert_eq!(sample(0.,1.,0.,4.,1.,true),0.15625);
    assert_eq!(sample(2.,5.,4.,8.,0.,false),2.);
    assert_eq!(adjust(6,1.,-5.),0.05);
    let m=unsafe{std::slice::from_raw_parts(model(1.,2.,3.,0.,90.,0.,2.,1.,1.),16)};
    assert!((m[2]+2.).abs()<1e-9);
    assert_eq!(m[14],3.);
}
